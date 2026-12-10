import {
  Array as Arr,
  Context,
  Duration,
  Effect,
  Layer,
  Option,
  RcMap,
  Ref,
  Scope,
  Semaphore,
  Stream,
} from "effect"
import {
  ClusterError,
  Entity,
  EntityAddress,
  EntityId,
  EntityProxy,
  EntityType,
  RunnerAddress,
  ShardId,
  Snowflake,
} from "effect/cluster"
import type { Sharding } from "effect/cluster"
import { type Rpc, RpcClient } from "effect/rpc"
import * as Erased from "./internal/erased.ts"

type Route = {
  readonly call: (
    entityId: string,
    tag: string,
    payload: unknown,
    discard: boolean,
  ) => Erased.Outcome
  readonly active: Effect.Effect<number>
}

class Routes extends Context.Service<Routes, Ref.Ref<ReadonlyMap<string, Route>>>()(
  "browser-entity/Routes",
) {}

type Shape = {
  readonly type: string
  readonly tags: ReadonlyArray<string>
  readonly streams: ReadonlySet<string>
}

type Instance = {
  readonly address: EntityAddress.EntityAddress
  readonly handlers: Readonly<Record<string, Erased.Handler>>
  readonly mailbox: Semaphore.Semaphore
}

type Options = {
  readonly maxIdleTime?: Duration.Input | undefined
  readonly concurrency?: number | "unbounded" | undefined
}

const ShardingTag = Context.Service<Sharding.Sharding, Sharding.Sharding["Service"]>(
  "effect/cluster/Sharding",
)

const runner = new RunnerAddress.RunnerAddress({ host: "browser", port: 0 })

const shardGroup = "default"

type ClientError =
  | ClusterError.MailboxFull
  | ClusterError.AlreadyProcessingMessage
  | ClusterError.PersistenceError
  | ClusterError.EntityNotAssignedToRunner

const addressOf = (type: string, entityId: string) =>
  new EntityAddress.EntityAddress({
    entityType: EntityType.make(type),
    entityId: EntityId.make(entityId),
    shardId: ShardId.make(shardGroup, 1),
  })

const unreachable = (type: string, entityId: string) =>
  new ClusterError.EntityNotAssignedToRunner({ address: addressOf(type, entityId) })

const shapeOf = <Type extends string, Rpcs extends Rpc.Any>(
  entity: Entity.Entity<Type, Rpcs>,
): Shape => ({
  type: entity.type,
  tags: Arr.fromIterable(entity.protocol.requests.keys()),
  streams: Erased.streamTags(entity.protocol.requests),
})

const permitsOf = (concurrency: Options["concurrency"]): number =>
  concurrency === "unbounded" ? Number.MAX_SAFE_INTEGER : (concurrency ?? 1)

const activate = <H, RX>(
  shape: Shape,
  build: Effect.Effect<H, never, RX>,
  registration: Context.Context<never>,
  options: Options | undefined,
) =>
  Effect.fnUntraced(function* (entityId: string) {
    const scope = yield* Effect.scope
    const address = addressOf(shape.type, entityId)
    const context = registration.pipe(
      Context.add(Entity.CurrentAddress, address),
      Context.add(Entity.CurrentRunnerAddress, runner),
      Context.add(Entity.KeepAliveHandler, () => Effect.void),
      Context.add(Scope.Scope, scope),
    )
    const handlers = yield* Erased.build(build, context)
    const mailbox = yield* Semaphore.make(permitsOf(options?.concurrency))
    return { address, handlers: Erased.handlers(handlers), mailbox } satisfies Instance
  })

const localRoute = (
  shape: Shape,
  instances: RcMap.RcMap<string, Instance>,
  ids: Snowflake.Snowflake.Generator,
): Route => {
  const invoke = (instance: Instance, tag: string, payload: unknown): unknown =>
    Option.match(Option.fromNullishOr(instance.handlers[tag]), {
      onNone: () => Effect.die(`${shape.type} has no handler for ${tag}`),
      onSome: (handler) =>
        handler(Erased.request(instance.address, tag, payload, ids.nextUnsafe())),
    })
  const watch = (entityId: string, tag: string, payload: unknown) =>
    Stream.unwrap(
      Effect.flatMap(RcMap.get(instances, entityId), (instance) =>
        Effect.as(
          Effect.acquireRelease(instance.mailbox.take(1), () => instance.mailbox.release(1)),
          Erased.asStream(invoke(instance, tag, payload)),
        ),
      ),
    )
  const ask = (entityId: string, tag: string, payload: unknown) =>
    Effect.scoped(
      Effect.flatMap(RcMap.get(instances, entityId), (instance) =>
        instance.mailbox.withPermits(1)(Erased.asEffect(invoke(instance, tag, payload))),
      ),
    )
  return {
    call: (entityId, tag, payload, discard) => {
      if (shape.streams.has(tag)) return watch(entityId, tag, payload)
      if (discard) return Effect.asVoid(Effect.forkDetach(ask(entityId, tag, payload)))
      return ask(entityId, tag, payload)
    },
    active: Effect.map(RcMap.keys(instances), (keys) => Arr.fromIterable(keys).length),
  }
}

const routeOf = (routes: Routes["Service"], type: string) =>
  Effect.flatMap(Ref.get(routes), (map) =>
    Option.match(Option.fromNullishOr(map.get(type)), {
      onNone: () => Effect.die(`browser-entity: no layer registers or proxies ${type}`),
      onSome: Effect.succeed,
    }),
  )

const clientOf = <Type extends string, Rpcs extends Rpc.Any>(
  routes: Routes["Service"],
  entity: Entity.Entity<Type, Rpcs>,
) => {
  const shape = shapeOf(entity)
  const route = routeOf(routes, shape.type)
  const method =
    (entityId: string, tag: string): Erased.Method =>
    (payload, options) =>
      shape.streams.has(tag)
        ? Stream.unwrap(
            Effect.map(route, (found) =>
              Erased.asStream(found.call(entityId, tag, payload, false)),
            ),
          )
        : Effect.flatMap(route, (found) =>
            Erased.asEffect(found.call(entityId, tag, payload, options?.discard === true)),
          )
  return (entityId: string) =>
    Erased.client<Rpcs, ClientError>(
      Object.fromEntries(shape.tags.map((tag) => [tag, method(entityId, tag)] as const)),
    )
}

const register = (routes: Routes["Service"], type: string, route: Route) =>
  Ref.update(routes, (map) => new Map([...map, [type, route]]))

const registerWith = (routes: Routes["Service"], ids: Snowflake.Snowflake.Generator) =>
  Effect.fnUntraced(function* <Type extends string, Rpcs extends Rpc.Any, H, RX>(
    entity: Entity.Entity<Type, Rpcs>,
    build: Effect.Effect<H, never, RX>,
    options?: Options,
  ) {
    const shape = shapeOf(entity)
    const registration = yield* Effect.context()
    const instances = yield* RcMap.make({
      lookup: activate(shape, build, registration, options),
      idleTimeToLive: options?.maxIdleTime ?? Duration.infinity,
    })
    yield* register(routes, shape.type, localRoute(shape, instances, ids))
  })

const sharding = Effect.gen(function* () {
  const routes = yield* Routes
  const ids = yield* Snowflake.makeGenerator
  const notStored = Effect.die("browser-entity keeps no message storage")
  return ShardingTag.of({
    getRegistrationEvents: Stream.empty,
    getShardId: (_entityId, group) => ShardId.make(group, 1),
    hasShardId: () => true,
    getSnowflake: Effect.sync(() => ids.nextUnsafe()),
    isShutdown: Effect.succeed(false),
    makeClient: (entity) => Effect.succeed(clientOf(routes, entity)),
    registerEntity: registerWith(routes, ids),
    registerSingleton: (_name, run) =>
      Effect.asVoid(Effect.forkScoped(Effect.catchCause(run, Effect.logError))),
    send: () => notStored,
    sendOutgoing: () => notStored,
    notify: () => notStored,
    reset: () => Effect.succeed(false),
    pollStorage: Effect.void,
    activeEntityCount: Effect.flatMap(Ref.get(routes), (map) =>
      Effect.map(
        Effect.forEach(map.values(), (route) => route.active),
        Arr.reduce(0, (total, count) => total + count),
      ),
    ),
  })
})

export const layer: Layer.Layer<Sharding.Sharding | Routes> = Layer.effect(
  ShardingTag,
  sharding,
).pipe(Layer.provideMerge(Layer.effect(Routes, Ref.make<ReadonlyMap<string, Route>>(new Map()))))

export const remote = <Type extends string, Rpcs extends Rpc.Any>(
  entity: Entity.Entity<Type, Rpcs>,
): Layer.Layer<never, never, Routes | RpcClient.Protocol | Rpc.MiddlewareClient<Rpcs>> =>
  Layer.effectDiscard(
    Effect.gen(function* () {
      const routes = yield* Routes
      const client = yield* RpcClient.make(EntityProxy.toRpcGroup(entity), { flatten: true })
      const proxy = Erased.flat(client)
      yield* register(routes, entity.type, {
        call: (entityId, tag, payload, discard) =>
          Erased.mapTransport(
            proxy(`${entity.type}.${discard ? `${tag}Discard` : tag}`, { entityId, payload }),
            () => unreachable(entity.type, entityId),
          ),
        active: Effect.succeed(0),
      })
    }),
  )
