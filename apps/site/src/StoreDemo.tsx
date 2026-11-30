import { Effect, Schema } from "effect"
import { Store, View } from "spar"

const State = Schema.Struct({ count: Schema.Finite })

type State = typeof State.Type

export class CounterStore extends Store.Tag<CounterStore>()("site/Counter", {
  state: State,
  initialState: { count: 0 },
  actions: {
    incremented: Store.action(Schema.Void, (state: State): State => ({ count: state.count + 1 })),
  },
  selectors: {
    count: Store.selector(Schema.Finite, (state: State) => state.count),
  },
  tasks: {
    reset: Store.task(Schema.Void, {
      result: Schema.Void,
      run: () => Effect.sleep("2 seconds"),
      finish: (): State => ({ count: 0 }),
      mode: "switch",
      refuses: ["incremented", "reset"],
    }),
  },
}) {}

const Panel = Effect.fn("Panel")(
  function* () {
    const store = yield* CounterStore

    return {
      count: store.select.count,
      resetting: store.running.reset,
      onIncrement: store.commands.incremented(),
      onReset: store.tasks.reset(),
    }
  },
  Effect.map(
    View.of((props) => (
      <section class="demo" aria-label="Live example: a store and a reset">
        <p class="demo-label">Live example</p>
        <p class="demo-count">
          <output aria-label="Count">{props.count}</output>
          <output class="demo-status" aria-label="Counter status">
            {props.resetting ? "resetting" : "counting"}
          </output>
        </p>
        <p>
          <button type="button" class="spar-button spar-primary" onClick={props.onIncrement}>
            Add 1
          </button>{" "}
          <button type="button" class="spar-button" onClick={props.onReset}>
            Reset after two seconds
          </button>
        </p>
        <p class="hint">
          Press Reset twice: the second press is ignored, because the reset is already running.
        </p>
      </section>
    )),
  ),
)

export const StoreDemo = CounterStore.with(Panel)
