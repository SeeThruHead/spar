import { Effect, pipe, Schema } from "effect"
import { Component, Props, Reactive, UiState } from "spar"
import { Todo, TodoStore } from "./TodoStore.ts"

const TodoRow = Component.make(
  { todo: Props.Reactive(Todo) },
  function* TodoRow({ todo }) {
    const store = yield* TodoStore
    const target = Effect.map(todo.get, ({ id }) => ({ id }))

    return {
      onToggle: Effect.flatMap(target, store.commands.toggled),
      onRemove: Effect.flatMap(target, store.commands.removed),
    }
  },
  ({ todo, onToggle, onRemove }) => (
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
  ),
)

export const Todos = Component.make(
  {},
  function* Todos() {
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
  ({ draft, rows, remaining, onAdd, onReverse }) => (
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
  ),
)
