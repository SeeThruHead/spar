import { Effect, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Reactive, Router, View } from "spar"
import {
  ProductParams,
  ProductQuery,
  SupplierQuery,
  home,
  nestedRoute,
  productRoute,
  slowRoute,
  twoAtOnceRoute,
} from "./Catalogue.ts"
import { Nested, TwoAtOnce } from "./Pair.tsx"
import { Shop } from "./Shop.ts"
import { MissingView, ProductView, SiteView } from "./SiteView.tsx"

const ProductPage = Effect.fn("ProductPage")(
  function* ({ params }: { readonly params: Reactive.Reactive<typeof ProductParams.Type> }) {
    const router = yield* Router.Router
    const product = yield* ProductQuery.ask(Reactive.map(params, (now) => now.id))
    const found = Reactive.map(product.result, AsyncResult.value)
    const supplier = yield* SupplierQuery.ask(
      Reactive.map(found, (shown) => Option.map(shown, (now) => now.supplierId)),
    )

    return {
      product: product.result,
      supplier: supplier.result,
      back: router.link(home, {}),
    }
  },
  Effect.map(View.of(ProductView)),
)

export const Site = Effect.fn("Site")(function* () {
  const router = yield* Router.Router

  return {
    cheese: router.link(productRoute, { id: "cheese" }),
    bread: router.link(productRoute, { id: "bread" }),
    page: yield* Router.outlet({
      routes: [
        Router.on(home, Shop),
        Router.on(twoAtOnceRoute, TwoAtOnce),
        Router.on(nestedRoute, Nested),
        Router.live(productRoute, ProductPage),
        Router.live(slowRoute, ProductPage),
      ],
      otherwise: MissingView,
    }),
  }
}, Effect.map(SiteView))
