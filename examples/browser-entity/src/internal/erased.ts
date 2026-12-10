import { Context, Effect, Option, Predicate, Stream } from "effect"
import { Entity, type EntityAddress, Envelope, type Snowflake } from "effect/cluster"
import { Headers } from "effect/http"
import { Rpc, type RpcClient, RpcSchema } from "effect/rpc"

export const request = (
  address: EntityAddress.EntityAddress,
  tag: string,
  payload: unknown,
  requestId: Snowflake.Snowflake,
): Entity.Request<Rpc.Any> =>
  new Entity.Request({
    [Envelope.TypeId]: Envelope.TypeId,
    _tag: "Request",
    requestId,
    address,
    tag: tag as never,
    payload: payload as never,
    headers: Headers.empty,
    lastSentChunk: Option.none(),
  })

export type Outcome = Effect.Effect<unknown> | Stream.Stream<unknown>

export type Method = (payload?: unknown, options?: { readonly discard?: boolean }) => Outcome

export type Handler = (request: unknown) => unknown

export type Flat = (
  tag: string,
  payload: unknown,
  options?: { readonly discard?: boolean },
) => Outcome

export const handlers = (value: unknown): Readonly<Record<string, Handler>> =>
  value as unknown as Readonly<Record<string, Handler>>

export const client = <Rpcs extends Rpc.Any, E>(
  methods: Readonly<Record<string, Method>>,
): RpcClient.RpcClient.From<Rpcs, E> => methods as unknown as RpcClient.RpcClient.From<Rpcs, E>

export const flat = (value: unknown): Flat => value as Flat

export const build = <A, RX>(
  effect: Effect.Effect<A, never, RX>,
  context: Context.Context<never>,
): Effect.Effect<A> => Effect.provideContext(effect, context as Context.Context<RX>)

export const streamTags = (requests: ReadonlyMap<string, unknown>): ReadonlySet<string> =>
  new Set(
    Array.from(requests.entries())
      .filter(([, rpc]) => RpcSchema.isStreamSchema((rpc as Rpc.AnyWithProps).successSchema))
      .map(([tag]) => tag),
  )

const unwrapped = (result: unknown): unknown =>
  Predicate.isObject(result) && Rpc.isWrapper(result) ? result.value : result

export const asEffect = (result: unknown): Effect.Effect<unknown> => {
  const value = unwrapped(result)
  return Effect.isEffect(value)
    ? (value as Effect.Effect<unknown>)
    : Effect.die(`not an Effect: ${String(value)}`)
}

export const asStream = (result: unknown): Stream.Stream<unknown> => {
  const value = unwrapped(result)
  return Stream.isStream(value)
    ? (value as Stream.Stream<unknown>)
    : Stream.die(`not a Stream: ${String(value)}`)
}

const isTransport = (error: unknown): boolean => Predicate.isTagged(error, "RpcClientError")

export const mapTransport = (outcome: Outcome, unreachable: () => unknown): Outcome =>
  Effect.isEffect(outcome)
    ? asEffect(
        Effect.mapError(outcome, (error: unknown) => (isTransport(error) ? unreachable() : error)),
      )
    : asStream(
        Stream.mapError(outcome, (error: unknown) => (isTransport(error) ? unreachable() : error)),
      )
