import { Context, Duration, Effect, Layer, RcMap, Stream, SubscriptionRef } from "effect"
import { Add, Counter, type TooHigh } from "./Counter.aggregate.ts"
import { decideOn } from "./decide.ts"

export type CounterHandle = {
  readonly count: Stream.Stream<number>
  readonly add: (by: number) => Effect.Effect<number, TooHigh>
}

export class Counters extends Context.Service<Counters, (id: string) => CounterHandle>()(
  "alchemy/Counters",
) {}

export const CountersInTab = Layer.effect(
  Counters,
  Effect.gen(function* () {
    const states = yield* RcMap.make({
      lookup: () => SubscriptionRef.make(Counter.definition.initial),
      idleTimeToLive: Duration.infinity,
    })
    const stateOf = (id: string) => Effect.scoped(RcMap.get(states, id))
    return Counters.of((id) => ({
      count: Stream.unwrap(
        Effect.map(stateOf(id), (state) =>
          Stream.map(SubscriptionRef.changes(state), (now) => now.count),
        ),
      ),
      add: (by) => Effect.flatMap(stateOf(id), (state) => decideOn(state, new Add({ id, by }))),
    }))
  }),
)
