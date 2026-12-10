import { Effect } from "effect"
import { View } from "spar/render"
import { Cart, type CartState, type Sku, itemCount, limit, totalOf } from "../entities/Cart.ts"
import { notice, watched } from "./watched.ts"

const skus: ReadonlyArray<Sku> = ["tea", "cake", "jam"]

const empty: CartState = { lines: [] }

export const CartPanel = Effect.fn("CartPanel")(
  function* (props: { readonly id: string }) {
    const cart = (yield* Cart.client)(props.id)
    const refusal = yield* notice
    return {
      cart: yield* watched(empty, cart.Watch()),
      refusal: refusal.text,
      onAdd: (sku: Sku) =>
        cart.AddItem({ sku }).pipe(
          Effect.andThen(refusal.clear),
          Effect.catchTag("CartFull", (full) => refusal.say(`The cart holds ${full.limit} items`)),
          Effect.ignore,
        ),
      onRemove: (sku: Sku) =>
        Effect.ignoreCause(Effect.andThen(cart.RemoveItem({ sku }), refusal.clear), { log: true }),
    }
  },
  Effect.map(
    View.of(({ cart, refusal, onAdd, onRemove }) => (
      <section aria-label="Cart">
        <h2>Cart (a store entity, event-sourced)</h2>
        <p>
          {skus.map((sku) => (
            <button key={sku} onClick={onAdd(sku)}>
              Add {sku}
            </button>
          ))}
        </p>
        <ul aria-label="Cart lines">
          {cart.lines.map((line) => (
            <li key={line.sku}>
              {line.sku} × {line.quantity}{" "}
              <button onClick={onRemove(line.sku)}>Remove one {line.sku}</button>
            </li>
          ))}
        </ul>
        <p>
          <output aria-label="Items">{itemCount(cart)}</output> of {limit} items, total{" "}
          <output aria-label="Total">{totalOf(cart)}</output>
        </p>
        <p role="alert">{refusal}</p>
      </section>
    )),
  ),
)
