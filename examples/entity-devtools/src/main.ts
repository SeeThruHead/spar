import { Effect } from "effect"
import { App } from "spar"
import { shop } from "./layers.ts"
import { Shop } from "./Shop.tsx"

const scheme = location.protocol === "https:" ? "wss" : "ws"

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))

  return yield* App.mount(Shop, { target, layer: shop(`${scheme}://${location.host}/rpc`) })
})

Effect.runFork(program)
