import { Effect, Layer, Schema, Stream, SubscriptionRef } from "effect"
import { Entity } from "effect/cluster"
import { Rpc } from "effect/rpc"
import { Add, Counter, TooHigh } from "./Counter.aggregate.ts"
import { Counters } from "./Counters.ts"
import { decideOn } from "./decide.ts"

export const CounterEntity = Entity.make("AlchemyCounter", [
  Rpc.make("Add", { payload: { by: Schema.Int }, success: Schema.Int, error: TooHigh }),
  Rpc.make("Watch", { success: Schema.Int, stream: true }),
])

export const CounterEntityLive = CounterEntity.toLayer(
  Effect.gen(function* () {
    const { entityId: id } = yield* Entity.CurrentAddress
    const state = yield* SubscriptionRef.make(Counter.definition.initial)
    return CounterEntity.of({
      Add: ({ payload }) => decideOn(state, new Add({ id, by: payload.by })),
      Watch: () => Rpc.fork(Stream.map(SubscriptionRef.changes(state), (now) => now.count)),
    })
  }),
)

export const CountersOnCluster = Layer.effect(
  Counters,
  Effect.map(CounterEntity.client, (client) =>
    Counters.of((id) => ({
      count: Stream.orDie(client(id).Watch()),
      add: (by) =>
        client(id)
          .Add({ by })
          .pipe(
            Effect.catchTags({
              MailboxFull: Effect.die,
              AlreadyProcessingMessage: Effect.die,
              EntityNotAssignedToRunner: Effect.die,
              PersistenceError: Effect.die,
            }),
          ),
    })),
  ),
)
