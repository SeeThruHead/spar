import { Effect, Layer } from "effect"
import { BrowserEntity } from "browser-entity"
import { mount } from "spar/render"
import { Counter } from "../src/entities/Counter.ts"
import { serverProtocol } from "../src/entities/layers.ts"
import { CounterCard } from "../src/views/CounterCard.tsx"

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))
  return yield* mount(() => CounterCard({ id: "a" }), {
    target,
    layer: BrowserEntity.remote(Counter).pipe(
      Layer.provide(serverProtocol("ws://localhost/rpc")),
      Layer.provideMerge(BrowserEntity.layer),
    ),
  })
})

Effect.runFork(program)
