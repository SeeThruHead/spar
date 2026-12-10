import { Effect, Match, Schema, SubscriptionRef } from "effect"
import { Entity } from "effect/cluster"
import { Rpc } from "effect/rpc"
import { aggregate } from "./aggregate.ts"

export const Sku = Schema.Literals(["tea", "cake", "jam"])

export type Sku = typeof Sku.Type

export const prices: Readonly<Record<Sku, number>> = { tea: 4, cake: 6, jam: 3 }

export const Line = Schema.Struct({ sku: Sku, quantity: Schema.Int })

export const CartState = Schema.Struct({ lines: Schema.Array(Line) })

export type CartState = typeof CartState.Type

export const CartEvent = Schema.TaggedUnion({
  ItemAdded: { sku: Sku },
  ItemRemoved: { sku: Sku },
})

export type CartEvent = typeof CartEvent.Type

export class CartFull extends Schema.TaggedError<CartFull, { readonly brand: unique symbol }>()(
  "CartFull",
  { limit: Schema.Int },
) {}

export const limit = 5

export const itemCount = (state: CartState): number =>
  state.lines.reduce((total, line) => total + line.quantity, 0)

export const totalOf = (state: CartState): number =>
  state.lines.reduce((total, line) => total + line.quantity * prices[line.sku], 0)

const changed = (state: CartState, sku: Sku, by: number): CartState => {
  const present = state.lines.some((line) => line.sku === sku)
  const lines = present
    ? state.lines.map((line) => (line.sku === sku ? { sku, quantity: line.quantity + by } : line))
    : [...state.lines, { sku, quantity: by }]
  return { lines: lines.filter((line) => line.quantity > 0) }
}

export const evolve = (state: CartState, event: CartEvent): CartState =>
  Match.valueTags(event, {
    ItemAdded: ({ sku }) => changed(state, sku, 1),
    ItemRemoved: ({ sku }) => changed(state, sku, -1),
  })

export const Cart = Entity.make("Cart", [
  Rpc.make("AddItem", { payload: { sku: Sku }, success: CartState, error: CartFull }),
  Rpc.make("RemoveItem", { payload: { sku: Sku }, success: CartState }),
  Rpc.make("Watch", { success: CartState, stream: true }),
])

const adding = (sku: Sku) =>
  Effect.fnUntraced(function* (state: CartState) {
    if (itemCount(state) >= limit) return yield* new CartFull({ limit })
    return [CartEvent.cases.ItemAdded.make({ sku })]
  })

const removing = (sku: Sku) => (state: CartState) =>
  Effect.succeed(
    state.lines.some((line) => line.sku === sku) ? [CartEvent.cases.ItemRemoved.make({ sku })] : [],
  )

export const CartLive = Cart.toLayer(
  Effect.gen(function* () {
    const { entityId } = yield* Entity.CurrentAddress
    const cart = yield* aggregate({
      key: `Cart/${entityId}`,
      events: CartEvent,
      initial: { lines: [] },
      evolve,
    })
    return Cart.of({
      AddItem: ({ payload }) => cart.decide(adding(payload.sku)),
      RemoveItem: ({ payload }) => cart.decide(removing(payload.sku)),
      Watch: () => SubscriptionRef.changes(cart.state),
    })
  }),
  { concurrency: "unbounded" },
)
