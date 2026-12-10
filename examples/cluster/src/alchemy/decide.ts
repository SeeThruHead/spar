import { Cause, DateTime, Effect, SubscriptionRef } from "effect"
import { type Add, Counter } from "./Counter.aggregate.ts"

export type CounterState = typeof Counter.definition.state.Type

export const decideOn = (state: SubscriptionRef.SubscriptionRef<CounterState>, add: Add) =>
  SubscriptionRef.modifyEffect(
    state,
    Effect.fnUntraced(function* (now) {
      const at = yield* DateTime.now
      const outcome = Counter.predict(now, add, { now: at })
      if (outcome._tag === "Rejected") return yield* outcome.rejection
      if (outcome._tag === "Unpredictable") {
        return yield* Effect.die(Cause.squash(outcome.cause))
      }
      return [outcome.state.count, outcome.state] as const
    }),
  )
