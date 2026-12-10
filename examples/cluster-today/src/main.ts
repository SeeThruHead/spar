import { Effect, Layer } from "effect"
import { KeyValueStore } from "effect/persistence"
import { App, Backend } from "spar"
import { TodosClient } from "./api.ts"
import { CartStore, CounterStore, TodosQuery } from "./stores.ts"
import { Page } from "./views.tsx"

const layer = Layer.mergeAll(CounterStore.layer, CartStore.layerSaved, TodosQuery.live).pipe(
  Layer.provideMerge(TodosClient.layer),
  Layer.provide(Backend.layer),
  Layer.provide(KeyValueStore.layerStorage(() => localStorage)),
)

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))
  return yield* App.mount(Page, { target, layer })
})

Effect.runFork(program)
