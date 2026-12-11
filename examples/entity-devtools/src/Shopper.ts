import { Effect } from "effect"
import { Entity } from "effect/cluster"
import { Rpc } from "effect/rpc"
import { Basket } from "./Basket.ts"
import { Sku, Stock } from "./Stock.ts"

export const Shopper = Entity.make("Shopper", [
  Rpc.make("Look"),
  Rpc.make("Reset"),
  Rpc.make("Reserve", { payload: { sku: Sku } }),
])

export const ShopperLive = Shopper.toLayer(
  Effect.gen(function* () {
    const basket = yield* Basket
    const stock = yield* Stock.client

    const look = (sku: Sku) =>
      stock(sku)
        .Count()
        .pipe(Effect.flatMap((left) => basket.commands.counted({ sku, left })))

    const restock = (sku: Sku) =>
      stock(sku)
        .Restock()
        .pipe(Effect.flatMap((left) => basket.commands.counted({ sku, left })))

    return Shopper.of({
      Look: () => Effect.orDie(Effect.forEach(Sku.literals, look, { discard: true })),
      Reset: () =>
        basket.commands
          .emptied()
          .pipe(
            Effect.andThen(Effect.forEach(Sku.literals, restock, { discard: true })),
            Effect.orDie,
          ),
      Reserve: ({ payload: { sku } }) =>
        stock(sku)
          .Reserve()
          .pipe(
            Effect.flatMap((left) => basket.commands.reserved({ sku, left })),
            Effect.catchTag("SoldOut", () => basket.commands.soldOut(sku)),
            Effect.orDie,
          ),
    })
  }),
)
