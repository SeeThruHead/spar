import { describe, expect, it } from "@effect/vitest"
import { Effect, Layer, Stream } from "effect"
import { BrowserEntity } from "browser-entity"
import { CounterEntityLive, CountersOnCluster } from "../src/alchemy/CounterEntity.ts"
import { Counters, CountersInTab } from "../src/alchemy/Counters.ts"

const layers: ReadonlyArray<readonly [string, Layer.Layer<Counters>]> = [
  ["a store in the tab", CountersInTab],
  [
    "a Cluster entity",
    CountersOnCluster.pipe(
      Layer.provideMerge(CounterEntityLive),
      Layer.provide(BrowserEntity.layer),
    ),
  ],
]

const journey = Effect.gen(function* () {
  const a = (yield* Counters)("a")
  const b = (yield* Counters)("b")
  yield* Effect.repeat(a.add(1), { times: 4 })
  const refused = yield* Effect.flip(a.add(1))
  yield* b.add(2)
  const counts = yield* Effect.forEach([a.count, b.count], Stream.runHead)
  return { refused, counts }
})

describe.each(layers)("the Alchemy counter as %s", (_, layer) => {
  it.live("decides, evolves and refuses past the limit", () =>
    Effect.gen(function* () {
      const { refused, counts } = yield* journey
      expect(refused._tag).toBe("TooHigh")
      expect(refused.max).toBe(5)
      expect(counts.map((count) => count.valueOrUndefined)).toEqual([5, 2])
    }).pipe(Effect.provide(layer)),
  )
})
