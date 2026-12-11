import { Effect, Ref, Schema } from "effect"
import { Entity } from "effect/cluster"
import { Sku, SoldOut, Stock } from "../src/Stock.ts"

export const shelf = 3

export const StockLive = Stock.toLayer(
  Effect.gen(function* () {
    const address = yield* Entity.CurrentAddress
    const sku = yield* Effect.orDie(Schema.decodeUnknownEffect(Sku)(address.entityId))
    const left = yield* Ref.make(shelf)

    return Stock.of({
      Count: () => Ref.get(left),
      Restock: () => Ref.set(left, shelf).pipe(Effect.as(shelf)),
      Reserve: Effect.fnUntraced(function* () {
        const before = yield* Ref.get(left)
        if (before === 0) return yield* new SoldOut({ sku })

        return yield* Ref.updateAndGet(left, (n) => n - 1)
      }),
    })
  }),
)
