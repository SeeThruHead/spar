import { Effect, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Reactive, UiState, View } from "spar"
import { TodosClient } from "./api.ts"
import { CartStore, CounterStore, type Filter, type Sku, TodosQuery, limit } from "./stores.ts"

const skus: ReadonlyArray<Sku> = ["tea", "cake", "jam"]

const CounterCard = Effect.fn("CounterCard")(
  function* (props: { readonly id: string }) {
    const store = yield* CounterStore
    return {
      id: props.id,
      count: Reactive.map(store.select.counts, (counts) => counts[props.id] ?? 0),
      onAdd: store.commands.added({ id: props.id }),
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

const CartPanel = Effect.fn("CartPanel")(
  function* () {
    const store = yield* CartStore
    return {
      lines: store.select.lines,
      items: store.select.items,
      total: store.select.total,
      full: store.select.full,
      onAdd: (sku: Sku) => store.commands.added({ sku }),
      onRemove: (sku: Sku) => store.commands.removed({ sku }),
    }
  },
  Effect.map(
    View.of(({ lines, items, total, full, onAdd, onRemove }) => (
      <section aria-label="Cart">
        <h2>Cart</h2>
        <p>
          {skus.map((sku) => (
            <button key={sku} onClick={onAdd(sku)}>
              Add {sku}
            </button>
          ))}
        </p>
        <ul aria-label="Cart lines">
          {lines.map(({ sku, quantity }) => (
            <li key={sku}>
              {sku} × {quantity} <button onClick={onRemove(sku)}>Remove one {sku}</button>
            </li>
          ))}
        </ul>
        <p>
          <output aria-label="Items">{items}</output> of {limit} items, total{" "}
          <output aria-label="Total">{total}</output>
        </p>
        <p role="alert">{full ? `The cart holds ${limit} items` : ""}</p>
      </section>
    )),
  ),
)

const NewTodo = Effect.fn("NewTodo")(
  function* () {
    const client = yield* TodosClient
    const query = yield* TodosQuery
    const draft = yield* UiState.make("draft", Schema.String, "")
    const refusal = yield* UiState.make("refusal", Schema.String, "")
    const say = Effect.fnUntraced(function* (text: string) {
      yield* UiState.set(refusal, text)
    })
    return {
      refusal,
      onType: (text: string) => UiState.set(draft, text),
      onAdd: Effect.flatMap(draft.get, (title) => client.Add({ title })).pipe(
        Effect.andThen(Effect.provideService(TodosQuery.invalidate, TodosQuery, query)),
        Effect.andThen(say("")),
        Effect.catchTags({
          TitleEmpty: () => say("A todo needs a title"),
          RpcClientError: () => say("The server is unreachable"),
        }),
      ),
    }
  },
  Effect.map((props) => (
    <section aria-label="New todo">
      <h2>Todos</h2>
      <input aria-label="Todo title" onInput={(event) => props.onType(event.currentTarget.value)} />
      <button onClick={props.onAdd}>Add todo</button>
      <p role="alert">{props.refusal}</p>
    </section>
  )),
)

const TodoPanel = Effect.fn("TodoPanel")(
  function* (props: { readonly filter: Filter; readonly label: string }) {
    const client = yield* TodosClient
    const query = yield* TodosQuery
    const asked = yield* TodosQuery.ask(props.filter)
    return {
      label: props.label,
      todos: asked.result,
      onToggle: (id: string) =>
        client
          .Toggle({ id })
          .pipe(
            Effect.andThen(Effect.provideService(TodosQuery.invalidate, TodosQuery, query)),
            Effect.ignore,
          ),
    }
  },
  Effect.map(
    View.of(({ label, todos, onToggle }) => (
      <article aria-label={label}>
        <h3>{label}</h3>
        {AsyncResult.isSuccess(todos) ? (
          <ul aria-label={`${label} items`}>
            {todos.value.map((todo) => (
              <li key={todo.id}>
                <label>
                  <input type="checkbox" checked={todo.done} onChange={onToggle(todo.id)} />
                  {todo.title}
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status">{AsyncResult.isFailure(todos) ? "Server unreachable" : "Loading"}</p>
        )}
      </article>
    )),
  ),
)

export const Page = Effect.fn("Page")(() =>
  Effect.sync(() => (
    <main>
      <h1>Spar today</h1>
      <section aria-label="Counters">
        <CounterCard id="a" />
        <CounterCard id="b" />
      </section>
      <CartPanel />
      <NewTodo />
      <section aria-label="Queries">
        <TodoPanel filter="all" label="All todos" />
        <TodoPanel filter="all" label="All todos again" />
        <TodoPanel filter="open" label="Open todos" />
      </section>
    </main>
  )),
)
