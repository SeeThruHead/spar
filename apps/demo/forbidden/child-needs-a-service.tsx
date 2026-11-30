import { Layer } from "effect"
import { App, Component } from "spar"
import { CounterStore } from "../src/counter/CounterStore.ts"

const CountLabel = Component.make(
  {},
  function* CountLabel() {
    const store = yield* CounterStore

    return { count: store.select.count }
  },
  (props) => <output>{props.count}</output>,
)

const Page = Component.make({}, function Page() {
  return (
    <main>
      <h1>Counter</h1>
      <CountLabel />
    </main>
  )
})

export const program = App.mount(Page, { target: document.body, layer: Layer.empty })
