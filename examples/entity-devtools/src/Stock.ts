import { Schema } from "effect"
import { Entity } from "effect/cluster"
import { Rpc } from "effect/rpc"

export const Sku = Schema.Literals(["tea", "mug"])

export type Sku = typeof Sku.Type

export class SoldOut extends Schema.TaggedError<SoldOut, { readonly brand: unique symbol }>()(
  "SoldOut",
  { sku: Sku },
) {}

export const Stock = Entity.make("Stock", [
  Rpc.make("Count", { success: Schema.Int }),
  Rpc.make("Reserve", { success: Schema.Int, error: SoldOut }),
  Rpc.make("Restock", { success: Schema.Int }),
])
