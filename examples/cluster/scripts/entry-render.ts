import { Effect, Layer } from "effect"
import { mount } from "spar/render"
import { Counter } from "../src/bundle/RenderCounter.tsx"

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))
  return yield* mount(Counter, { target, layer: Layer.empty })
})

Effect.runFork(program)
