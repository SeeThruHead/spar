import { Effect, Layer } from "effect"
import { mount } from "spar/render"
import { BenchPage } from "../src/bench/BenchPage.tsx"

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))
  return yield* mount(BenchPage, { target, layer: Layer.empty })
})

Effect.runFork(program)
