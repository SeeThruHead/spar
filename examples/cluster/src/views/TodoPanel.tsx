import { Effect } from "effect"
import { View } from "spar/render"
import { type Filter, type QueryView, QueryState, TodoQuery } from "../entities/TodoQuery.ts"
import { Todos, listId } from "../entities/Todos.ts"
import { watched } from "./watched.ts"

const loading: QueryView = { state: QueryState.cases.Loading.make({}), opened: 0 }

export const TodoPanel = Effect.fn("TodoPanel")(
  function* (props: { readonly filter: Filter; readonly label: string }) {
    const query = (yield* TodoQuery.client)(props.filter)
    const todos = (yield* Todos.client)(listId)
    return {
      label: props.label,
      view: yield* watched(loading, query.Watch()),
      onToggle: (id: string) => Effect.ignoreCause(todos.Toggle({ id }), { log: true }),
    }
  },
  Effect.map(
    View.of(({ label, view, onToggle }) => (
      <article aria-label={label}>
        <h3>{label}</h3>
        <p>
          Server streams this query opened:{" "}
          <output aria-label={`${label} streams`}>{view.opened}</output>
        </p>
        {view.state._tag === "Loaded" ? (
          <ul aria-label={`${label} items`}>
            {view.state.todos.map((todo) => (
              <li key={todo.id}>
                <label>
                  <input type="checkbox" checked={todo.done} onChange={onToggle(todo.id)} />
                  {todo.title}
                </label>
              </li>
            ))}
          </ul>
        ) : view.state._tag === "Offline" ? (
          <p role="status">Server unreachable, retrying</p>
        ) : (
          <p role="status">Loading</p>
        )}
      </article>
    )),
  ),
)
