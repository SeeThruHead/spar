import { Schema } from "effect"
import { Store } from "spar"
import { Sku } from "./Stock.ts"

const Counts = Schema.Record(Schema.String, Schema.Int)

const State = Schema.Struct({
  taken: Counts,
  left: Counts,
  asking: Schema.NullOr(Sku),
  soldOut: Schema.NullOr(Sku),
})

type State = typeof State.Type

const Left = Schema.Struct({ sku: Sku, left: Schema.Int })

const plus = (counts: typeof Counts.Type, sku: Sku) => ({
  ...counts,
  [sku]: (counts[sku] ?? 0) + 1,
})

const statusOf = (state: State): string => {
  if (state.asking !== null) return `Asking the server for ${state.asking}`
  if (state.soldOut !== null) return `No ${state.soldOut} left`
  return ""
}

const empty: State = { taken: {}, left: {}, asking: null, soldOut: null }

export class Basket extends Store.Tag<Basket>()("Basket", {
  state: State,
  initialState: empty,
  savedAs: "entity-devtools/basket.v1",
  actions: {
    emptied: Store.action(Schema.Void, (): State => empty),
    counted: Store.action(Left, (state: State, { sku, left }): State => ({
      ...state,
      left: { ...state.left, [sku]: left },
    })),
    asked: Store.action(Sku, (state: State, sku: Sku): State => ({
      ...state,
      asking: sku,
      soldOut: null,
    })),
    reserved: Store.action(Left, (state: State, { sku, left }): State => ({
      taken: plus(state.taken, sku),
      left: { ...state.left, [sku]: left },
      asking: null,
      soldOut: null,
    })),
    soldOut: Store.action(Sku, (state: State, sku: Sku): State => ({
      ...state,
      left: { ...state.left, [sku]: 0 },
      asking: null,
      soldOut: sku,
    })),
  },
  selectors: {
    taken: Store.selector(Counts, (state: State) => state.taken),
    left: Store.selector(Counts, (state: State) => state.left),
    status: Store.selector(Schema.String, statusOf),
  },
}) {}
