import { Effect, Schema } from "effect"
import { Events, UiState, View } from "spar"
import { ResetCounterStore } from "./ResetCounterStore.ts"

const delayed = Effect.fnUntraced(function* () {
  const store = yield* ResetCounterStore
  const saved = yield* store.select.resetDuration.get
  const delay = yield* UiState.make("delay", Schema.String, String(saved))

  return {
    delay,
    onDelay: (typed: string) => [
      UiState.set(delay, typed),
      store.commands.resetDurationChanged(Number(typed)),
    ],
  }
})

const ResetCounterPanel = Effect.fn("ResetCounterPanel")(
  function* () {
    const store = yield* ResetCounterStore
    const onIncrement = store.commands.incremented()

    yield* Events.onWindow("keydown", (event) => (event.key === "+" ? onIncrement : []))

    return {
      count: store.select.count,
      resetting: store.running.reset,
      onIncrement,
      onReset: store.tasks.reset(),
      ...(yield* delayed()),
    }
  },
  Effect.map(
    View.of((props) => (
      <section class="reset-counter" aria-label="Counter">
        <h2>Counter</h2>
        <p>
          <output aria-label="Count">{props.count}</output>{" "}
          <output aria-label="Counter status">{props.resetting ? "Resetting" : "Counting"}</output>
        </p>
        <p>
          <button type="button" class="spar-button" onClick={props.onIncrement}>
            Add 1
          </button>{" "}
          <button type="button" class="spar-button spar-quiet" onClick={props.onReset}>
            Reset after a delay
          </button>
        </p>
        <label>
          Delay in seconds{" "}
          <input
            type="number"
            min="0"
            value={props.delay}
            onInput={(event) => props.onDelay(event.currentTarget.value)}
          />
        </label>
        <p class="hint">
          The + key adds 1 too. While the reset runs, the store refuses Add 1 and a second reset:
          the reset is one task of the store, and it names what it refuses.
        </p>
      </section>
    )),
  ),
)

export const ResetCounter = ResetCounterStore.with(ResetCounterPanel)
