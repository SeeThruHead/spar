import { Effect, Schema } from "effect"
import { Reactive, UiState } from "spar"
import { Basket } from "./Basket.ts"
import { HowItWorks } from "./HowItWorks.tsx"
import { Shopper } from "./Shopper.ts"
import type { Sku } from "./Stock.ts"

type Counts = Reactive.Reactive<Record<string, number>>

const View = Schema.Literals(["shop", "how"])

const countOf = (counts: Counts, sku: Sku, unknown: string) =>
  Reactive.map(counts, (all) => String(all[sku] ?? unknown))

const pressed = (view: Reactive.Reactive<typeof View.Type>, mine: typeof View.Type) =>
  Reactive.map(view, (now) => (now === mine ? "true" : "false"))

export const Shop = Effect.fn("Shop")(
  function* () {
    const basket = yield* Basket
    const me = (yield* Shopper.client)("me")
    const view = yield* UiState.make("view", View, "shop")
    const lit = yield* UiState.make("lit", Schema.Array(Schema.Int), [])

    const steps = Effect.fnUntraced(function* (sku: Sku, pause: Effect.Effect<void>) {
      yield* UiState.set(lit, [1])
      yield* pause
      yield* basket.commands.asked(sku)
      yield* UiState.set(lit, [2])
      yield* pause
      yield* UiState.set(lit, [3, 4, 5])
      yield* pause
      yield* Effect.orDie(me.Reserve({ sku }))
      yield* UiState.set(lit, [6])
      yield* pause
      yield* UiState.set(lit, [7])
    })

    const reserve = (sku: Sku, pause: Effect.Effect<void>) =>
      steps(sku, pause).pipe(Effect.withSpan(`Reserve one ${sku}`))

    const slowly = Effect.sleep("1200 millis")

    yield* Effect.forkScoped(Effect.orDie(me.Look()))

    return {
      view,
      lit,
      teaTaken: countOf(basket.select.taken, "tea", "0"),
      teaLeft: countOf(basket.select.left, "tea", "…"),
      mugTaken: countOf(basket.select.taken, "mug", "0"),
      mugLeft: countOf(basket.select.left, "mug", "…"),
      status: basket.select.status,
      onTea: reserve("tea", Effect.void),
      onMug: reserve("mug", Effect.void),
      onSlowTea: reserve("tea", slowly),
      onShop: UiState.set(view, "shop"),
      onHow: UiState.set(view, "how"),
      onReset: [UiState.set(lit, []), me.Reset().pipe(Effect.orDie, Effect.withSpan("Reset demo"))],
    }
  },
  Effect.map((props) => (
    <div data-app="" data-view={props.view}>
      <nav aria-label="Views">
        <button aria-pressed={pressed(props.view, "shop")} onClick={props.onShop}>
          Shop
        </button>
        <button aria-pressed={pressed(props.view, "how")} onClick={props.onHow}>
          How it works
        </button>
        <button data-reset="" onClick={props.onReset}>
          Reset demo
        </button>
      </nav>
      <main hidden={Reactive.map(props.view, (now) => now !== "shop")}>
        <h1>Basket: a browser entity kept in IndexedDB</h1>
        <section aria-label="Tea">
          <h2>Tea</h2>
          <p>
            In basket <output aria-label="Tea in basket">{props.teaTaken}</output>, left on the
            server <output aria-label="Tea left">{props.teaLeft}</output>
          </p>
          <button onClick={props.onTea}>Reserve one tea</button>
        </section>
        <section aria-label="Mug">
          <h2>Mug</h2>
          <p>
            In basket <output aria-label="Mug in basket">{props.mugTaken}</output>, left on the
            server <output aria-label="Mug left">{props.mugLeft}</output>
          </p>
          <button onClick={props.onMug}>Reserve one mug</button>
        </section>
        <p role="status">{props.status}</p>
      </main>
      <div hidden={Reactive.map(props.view, (now) => now !== "how")}>
        <HowItWorks
          lit={props.lit}
          teaTaken={props.teaTaken}
          teaLeft={props.teaLeft}
          onSlowTea={props.onSlowTea}
        />
      </div>
    </div>
  )),
)
