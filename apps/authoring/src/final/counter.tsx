import { Effect, Option } from "effect"
import { Events, Reactive } from "spar"
import { CounterAggregate } from "../adapter/counter.ts"
import { Increment, Reset } from "../domain/counter.ts"

const counterId = "main"

export const ResetCounter = Effect.fn("ResetCounter")(
  function* () {
    const counter = yield* CounterAggregate
    const onIncrement = counter.send(new Increment({ counterId }))

    yield* Events.onWindow("keydown", (event) => (event.key === "+" ? onIncrement : []))

    return {
      count: Reactive.map(counter.state, (state) => state.count),
      resetting: Reactive.map(counter.state, (state) => state.phase === "resetting"),
      refused: Reactive.map(
        counter.refused,
        Option.match({ onNone: () => "", onSome: (refusal) => refusal._tag }),
      ),
      onIncrement,
      onReset: counter.send(new Reset({ counterId })),
    }
  },
  Effect.map((props) => (
    <section aria-label="Counter">
      <output>{props.count}</output>
      <button onClick={props.onIncrement}>Add 1</button>
      <button onClick={props.onReset}>Reset after a delay</button>
      <p role="alert">{props.refused}</p>
    </section>
  )),
)
