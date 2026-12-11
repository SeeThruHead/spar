import { Effect } from "effect"
import { Reactive } from "spar"
import { Basket } from "./Basket.ts"
import { Shopper } from "./Shopper.ts"
import type { Sku } from "./Stock.ts"

type Counts = Reactive.Reactive<Record<string, number>>

const countOf = (counts: Counts, sku: Sku, unknown: string) =>
  Reactive.map(counts, (all) => String(all[sku] ?? unknown))

export const Shop = Effect.fn("Shop")(
  function* () {
    const basket = yield* Basket
    const me = (yield* Shopper.client)("me")
    const reserve = (sku: Sku) =>
      basket.commands
        .asked(sku)
        .pipe(
          Effect.andThen(me.Reserve({ sku })),
          Effect.orDie,
          Effect.withSpan(`Reserve one ${sku}`),
        )

    yield* Effect.forkScoped(Effect.orDie(me.Look()))

    return {
      teaTaken: countOf(basket.select.taken, "tea", "0"),
      teaLeft: countOf(basket.select.left, "tea", "…"),
      mugTaken: countOf(basket.select.taken, "mug", "0"),
      mugLeft: countOf(basket.select.left, "mug", "…"),
      status: basket.select.status,
      onTea: reserve("tea"),
      onMug: reserve("mug"),
    }
  },
  Effect.map((props) => (
    <main>
      <h1>Basket: a browser entity kept in IndexedDB</h1>
      <section aria-label="Tea">
        <h2>Tea</h2>
        <p>
          In basket <output aria-label="Tea in basket">{props.teaTaken}</output>, left on the server{" "}
          <output aria-label="Tea left">{props.teaLeft}</output>
        </p>
        <button onClick={props.onTea}>Reserve one tea</button>
      </section>
      <section aria-label="Mug">
        <h2>Mug</h2>
        <p>
          In basket <output aria-label="Mug in basket">{props.mugTaken}</output>, left on the server{" "}
          <output aria-label="Mug left">{props.mugLeft}</output>
        </p>
        <button onClick={props.onMug}>Reserve one mug</button>
      </section>
      <p role="status">{props.status}</p>
    </main>
  )),
)
