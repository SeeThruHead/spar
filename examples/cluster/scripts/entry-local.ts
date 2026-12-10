import { Effect, Layer } from "effect"
import { BrowserEntity } from "browser-entity"
import { mount } from "spar/render"
import { CounterLive } from "../src/entities/Counter.ts"
import { CounterCard } from "../src/views/CounterCard.tsx"

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))
  return yield* mount(() => CounterCard({ id: "a" }), {
    target,
    layer: CounterLive.pipe(Layer.provideMerge(BrowserEntity.layer)),
  })
})

Effect.runFork(program)
