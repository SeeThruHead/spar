import { Effect, Layer } from "effect"
import { App, View } from "spar"
import { CounterStore } from "../src/counter/CounterStore.ts"

const Waiting = () => <p>waiting</p>

const Count = Effect.fn("Count")(
  function* () {
    const store = yield* CounterStore

    return { count: store.select.count }
  },
  Effect.map(({ count }) => <output>{count}</output>),
)

const Page = View.split(Waiting, () => Promise.resolve(Count))

export const program = App.mount(Page, { target: document.body, layer: Layer.empty })
