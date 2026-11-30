import { Effect, Layer } from "effect"
import { App } from "spar"
import { CounterStore } from "../src/counter/CounterStore.ts"

const CountLabel = Effect.fn("CountLabel")(() =>
  Effect.map(CounterStore, (store) => <output>{store.select.count}</output>),
)

const Page = Effect.fn("Page")(() =>
  Effect.sync(() => (
    <main>
      <h1>Counter</h1>
      <CountLabel />
    </main>
  )),
)

export const program = App.mount(Page, { target: document.body, layer: Layer.empty })
