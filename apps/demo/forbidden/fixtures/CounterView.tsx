import { Schema } from "effect"
import { Component, Props } from "spar"

export const CounterView = Component.make(
  {
    count: Props.Reactive(Schema.Finite),
    doubled: Props.Reactive(Schema.Finite),
    onIncrement: Props.Action,
    onReset: Props.Action,
  },
  function CounterView({ count, doubled, onIncrement, onReset }) {
    return (
      <section aria-label="Counter">
        <h2>Counter</h2>
        <p>
          Count <output aria-label="Count">{count}</output>, doubled{" "}
          <output aria-label="Doubled">{doubled}</output>
        </p>
        <button onClick={onIncrement}>Add one</button>
        <button onClick={onReset}>Reset</button>
      </section>
    )
  },
)
