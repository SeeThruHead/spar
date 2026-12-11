import { Effect } from "effect"
import { Entity } from "effect/cluster"
import { Rpc } from "effect/rpc"
import { Basket } from "./Basket.ts"
import { Sku, Stock } from "./Stock.ts"

export const Shopper = Entity.make("Shopper", [Rpc.make("Reserve", { payload: { sku: Sku } })])

export const ShopperLive = Shopper.toLayer(
  Effect.gen(function* () {
    const basket = yield* Basket
    const stock = yield* Stock.client

    return Shopper.of({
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
