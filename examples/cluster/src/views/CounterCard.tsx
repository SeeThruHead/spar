import { Effect } from "effect"
import { Counter } from "../entities/Counter.ts"
import { watched } from "./watched.ts"

export const CounterCard = Effect.fn("CounterCard")(
  function* (props: { readonly id: string }) {
    const counter = (yield* Counter.client)(props.id)
    return {
      id: props.id,
      count: yield* watched(0, counter.Watch()),
      onAdd: Effect.ignoreCause(counter.Add({ by: 1 }), { log: true }),
    }
  },
  Effect.map((props) => (
    <article aria-label={`Counter ${props.id}`}>
      <h3>Counter {props.id}</h3>
      <output aria-label={`Count ${props.id}`}>{props.count}</output>
      <button onClick={props.onAdd}>Add one to {props.id}</button>
    </article>
  )),
)
