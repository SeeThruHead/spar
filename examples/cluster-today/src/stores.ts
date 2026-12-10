import { Effect, Schema } from "effect"
import { Query, Store } from "spar"
import { Todo, TodosClient } from "./api.ts"

const Counts = Schema.Struct({ counts: Schema.Record(Schema.String, Schema.Int) })

type Counts = typeof Counts.Type

export class CounterStore extends Store.Tag<CounterStore>()("today/Counters", {
  state: Counts,
  initialState: { counts: {} },
  actions: {
    added: Store.action(Schema.Struct({ id: Schema.String }), (state: Counts, { id }) => ({
      counts: { ...state.counts, [id]: (state.counts[id] ?? 0) + 1 },
    })),
  },
  selectors: {
    counts: Store.selector(Counts.fields.counts, (state: Counts) => state.counts),
  },
}) {}

export const Sku = Schema.Literals(["tea", "cake", "jam"])

export type Sku = typeof Sku.Type

export const prices: Readonly<Record<Sku, number>> = { tea: 4, cake: 6, jam: 3 }

export const limit = 5

const Line = Schema.Struct({ sku: Sku, quantity: Schema.Int })

const CartState = Schema.Struct({ lines: Schema.Array(Line) })

type CartState = typeof CartState.Type

const itemCount = (state: CartState) =>
  state.lines.reduce((total, line) => total + line.quantity, 0)

const changed = (state: CartState, sku: Sku, by: number): CartState => {
  const present = state.lines.some((line) => line.sku === sku)
  const lines = present
    ? state.lines.map((line) => (line.sku === sku ? { sku, quantity: line.quantity + by } : line))
    : [...state.lines, { sku, quantity: by }]
  return { lines: lines.filter((line) => line.quantity > 0) }
}

export class CartStore extends Store.Tag<CartStore>()("today/Cart", {
  state: CartState,
  initialState: { lines: [] },
  actions: {
    added: Store.action(Schema.Struct({ sku: Sku }), (state: CartState, { sku }) =>
      itemCount(state) >= limit ? state : changed(state, sku, 1),
    ),
    removed: Store.action(Schema.Struct({ sku: Sku }), (state: CartState, { sku }) =>
      changed(state, sku, -1),
    ),
  },
  selectors: {
    lines: Store.selector(CartState.fields.lines, (state: CartState) => state.lines),
    items: Store.selector(Schema.Int, itemCount),
    full: Store.selector(Schema.Boolean, (state: CartState) => itemCount(state) >= limit),
    total: Store.selector(Schema.Int, (state: CartState) =>
      state.lines.reduce((total, line) => total + line.quantity * prices[line.sku], 0),
    ),
  },
}) {}

export const Filter = Schema.Literals(["all", "open", "done"])

export type Filter = typeof Filter.Type

export class TodosQuery extends Query.Tag<TodosQuery>()("today/Todos", {
  input: Filter,
  success: Schema.Array(Todo),
  failure: Schema.Never,
  load: (filter: Filter) =>
    Effect.map(
      Effect.flatMap(Effect.service(TodosClient), (client) => client.List()),
      (todos) =>
        todos.filter((todo) => (filter === "all" ? true : todo.done === (filter === "done"))),
    ).pipe(Effect.orDie),
  staleAfter: "30 seconds",
}) {}
