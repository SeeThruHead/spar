import { Context, Effect, pipe, Schema } from "effect"
import { UiState, View } from "spar"
import { ShopStore } from "./ShopStore.ts"
import { CountingView, ShopView, StockView } from "./ShopView.tsx"

export class Stockroom extends Context.Service<
  Stockroom,
  { readonly count: Effect.Effect<number> }
>()("ssr/Stockroom") {}

const Stock = pipe(
  Effect.fn("Stock")(function* () {
    const stockroom = yield* Stockroom
    const count = yield* stockroom.count

    return { note: `${count} crates in the stockroom` }
  }, Effect.map(StockView)),
  View.pending(CountingView),
)

export const Shop = Effect.fn("Shop")(
  function* () {
    const store = yield* ShopStore
    const basket = yield* UiState.make("basket", Schema.Finite, 0)

    return {
      count: store.select.count,
      basket: UiState.value(basket),
      items: store.select.items,
      onRemove: (id: string) => store.commands.removed({ id }),
      stock: yield* View.mount(Stock, {}),
      onAdd: store.commands.stocked({ id: "pears", name: "Pears" }),
      onPick: UiState.update(basket, (now) => now + 1),
    }
  },
  Effect.map(View.of(ShopView)),
)
