import { Effect } from "effect"
import { Reactive } from "spar"
import { CounterStore } from "../src/counter/CounterStore.ts"

export const CountField = Effect.fn("CountField")(
  function* () {
    const store = yield* CounterStore

    return {
      count: Reactive.map(store.select.count, String),
      onCount: (typed: string) => store.commands.incremented({ by: Number(typed) }),
    }
  },
  Effect.map((props) => (
    <input
      type="number"
      value={props.count}
      onInput={(event) => props.onCount(event.currentTarget.value)}
    />
  )),
)
