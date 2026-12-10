import { Effect, Schema, SubscriptionRef } from "effect"
import { Entity } from "effect/cluster"
import { Rpc } from "effect/rpc"

export const Counter = Entity.make("Counter", [
  Rpc.make("Add", { payload: { by: Schema.Int }, success: Schema.Int }),
  Rpc.make("Watch", { success: Schema.Int, stream: true }),
])

export const CounterLive = Counter.toLayer(
  Effect.gen(function* () {
    const count = yield* SubscriptionRef.make(0)
    return Counter.of({
      Add: ({ payload }) => SubscriptionRef.updateAndGet(count, (n) => n + payload.by),
      Watch: () => SubscriptionRef.changes(count),
    })
  }),
  { concurrency: "unbounded" },
)
