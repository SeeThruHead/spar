import { Effect } from "effect"
import { KeyValueStore } from "effect/persistence"
import { mount } from "spar/render"
import { browserEntities } from "./entities/layers.ts"
import { Page } from "./views/Page.tsx"

const search = new URLSearchParams(location.search)

const scheme = location.protocol === "https:" ? "wss" : "ws"

const layer = browserEntities({
  server: `${scheme}://${location.host}/rpc`,
  counterOnServer: search.get("counter") === "server",
  alchemyAsEntity: search.get("alchemy") === "entity",
  storage: KeyValueStore.layerStorage(() => localStorage),
})

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))
  return yield* mount(Page, { target, layer })
})

Effect.runFork(program)
