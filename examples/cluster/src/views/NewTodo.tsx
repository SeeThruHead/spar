import { Clock, Effect, Random, SubscriptionRef } from "effect"
import { TodoRequest, Todos, listId } from "../entities/Todos.ts"
import { notice } from "./watched.ts"

export const NewTodo = Effect.fn("NewTodo")(
  function* () {
    const todos = (yield* Todos.client)(listId)
    const draft = yield* SubscriptionRef.make("")
    const refusal = yield* notice
    const send = Effect.fnUntraced(function* () {
      const title = yield* SubscriptionRef.get(draft)
      const at = yield* Clock.currentTimeMillis
      const salt = yield* Random.nextInt
      const request = TodoRequest.make(`${at}-${salt}`)
      return yield* todos.Add({ request, title }).pipe(Effect.timeout("1 second"))
    })
    const add = send().pipe(
      Effect.andThen(refusal.clear),
      Effect.catchTags({
        TitleEmpty: () => refusal.say("A todo needs a title"),
        TimeoutError: () => refusal.say("Saved on this device, it is sent when the server is back"),
        EntityNotAssignedToRunner: () => refusal.say("The server is unreachable"),
      }),
      Effect.ignoreCause({ log: true }),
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
