import { Effect, Schema } from "effect"
import { all } from "./calls.ts"

export const BenchPage = Effect.fn("BenchPage")(
  function* () {
    const timings = yield* all
    return yield* Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown))({
      runtime: navigator.userAgent,
      timings,
    })
  },
  Effect.orDie,
  Effect.map((text) => <pre id="out">{text}</pre>),
)
