import { Effect, SubscriptionRef } from "effect"
import { Todos, listId } from "../entities/Todos.ts"
import { notice } from "./watched.ts"

export const NewTodo = Effect.fn("NewTodo")(
  function* () {
    const todos = (yield* Todos.client)(listId)
    const draft = yield* SubscriptionRef.make("")
    const refusal = yield* notice
    const add = Effect.flatMap(SubscriptionRef.get(draft), (title) => todos.Add({ title })).pipe(
      Effect.andThen(refusal.clear),
      Effect.catchTags({
        TitleEmpty: () => refusal.say("A todo needs a title"),
        EntityNotAssignedToRunner: () => refusal.say("The server is unreachable"),
      }),
      Effect.ignore,
    )
    return {
      refusal: refusal.text,
      onType: (text: string) => SubscriptionRef.set(draft, text),
      onAdd: add,
    }
  },
  Effect.map((props) => (
    <section aria-label="New todo">
      <h2>Todos (a server entity, called by id over WebSocket)</h2>
      <input aria-label="Todo title" onInput={(event) => props.onType(event.currentTarget.value)} />
      <button onClick={props.onAdd}>Add todo</button>
      <p role="alert">{props.refusal}</p>
    </section>
  )),
)
