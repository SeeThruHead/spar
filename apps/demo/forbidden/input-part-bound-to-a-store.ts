import { Effect } from "effect"
import { Part, Reactive } from "spar"
import { CounterStore } from "../src/counter/CounterStore.ts"

export const field = Effect.map(CounterStore, (store) =>
  Part.forInput({ type: "text", value: Reactive.map(store.select.count, String) }),
)
