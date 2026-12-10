import { Effect } from "effect"
import { notice, watched } from "../views/watched.ts"
import { Counters } from "./Counters.ts"

export const AlchemyCounter = Effect.fn("AlchemyCounter")(
  function* (props: { readonly id: string }) {
    const counter = (yield* Counters)(props.id)
    const refusal = yield* notice
    return {
      id: props.id,
      count: yield* watched(0, counter.count),
      refusal: refusal.text,
      onAdd: counter.add(1).pipe(
        Effect.andThen(refusal.clear),
        Effect.catchTag("TooHigh", ({ max }) => refusal.say(`It stops at ${max}`)),
      ),
    }
  },
  Effect.map((props) => (
    <article aria-label={`Alchemy counter ${props.id}`}>
      <output aria-label={`Alchemy count ${props.id}`}>{props.count}</output>
      <button onClick={props.onAdd}>Add one to {props.id}</button>
      <p role="alert">{props.refusal}</p>
    </article>
  )),
)
