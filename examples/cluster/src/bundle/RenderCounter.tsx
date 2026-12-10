import { Effect, SubscriptionRef } from "effect"
import { Reactive } from "spar/render"

export const Counter = Effect.fn("Counter")(
  function* () {
    const count = yield* SubscriptionRef.make(0)
    return { count: Reactive.fromRef(count), onAdd: SubscriptionRef.update(count, (n) => n + 1) }
  },
  Effect.map((props) => <button onClick={props.onAdd}>{props.count}</button>),
)
