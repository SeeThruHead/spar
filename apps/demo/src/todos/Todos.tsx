import { Effect, pipe, Schema } from "effect"
import { Props, Reactive, UiState } from "spar"
import { Todo, TodoStore } from "./TodoStore.ts"

const TodoRow = Effect.fn("TodoRow")(
  function* ({ todo }: { readonly todo: Reactive.Reactive<Todo> }) {
    const store = yield* TodoStore
    const target = Effect.map(todo.get, ({ id }) => ({ id }))

    return {
      todo,
      onToggle: Effect.flatMap(target, store.commands.toggled),
      onRemove: Effect.flatMap(target, store.commands.removed),
    }
  },
  Effect.map(({ todo, onToggle, onRemove }) => (
    <li>
      <label>
        <input
          type="checkbox"
          checked={Reactive.map(todo, (item) => item.done)}
          onChange={onToggle}
        />
        {Reactive.map(todo, (item) => item.title)}
      </label>
      <button onClick={onRemove}>Remove</button>
    </li>
  )),
  Props.of({ todo: Props.Reactive(Todo) }),
)

export const Todos = Effect.fn("Todos")(
  function* () {
    const store = yield* TodoStore
    const draft = yield* UiState.make("draft", Schema.String, "")
    const rows = yield* pipe(
      store.select.todos,
      Reactive.mapBy(
        (todo: Todo) => todo.id,
        TodoRow,
        (todo) => ({ todo }),
      ),
    )

    return {
      draft,
      rows,
      remaining: store.select.remaining,
      onAdd: [
        Effect.flatMap(draft.get, (title) => store.commands.added({ title })),
        UiState.set(draft, ""),
      ],
      onReverse: store.commands.reversed(),
    }
  },
  Effect.map(({ draft, rows, remaining, onAdd, onReverse }) => (
    <section aria-label="Todos">
      <h2>Keyed list</h2>
      <input
        aria-label="New todo"
        placeholder="What needs doing?"
        value={draft}
        onInput={(event) => UiState.set(draft, event.currentTarget.value)}
      />
      <button onClick={onAdd}>Add todo</button>
      <button onClick={onReverse}>Reverse order</button>
      <ul aria-label="Todo list">{rows}</ul>
      <p>
        <output aria-label="Remaining">{remaining}</output> left
      </p>
    </section>
  )),
)
