import { describe, expect, it } from "@effect/vitest"
import { Effect, Fiber, Layer, Schema, Stream, SubscriptionRef } from "effect"
import { Entity, type Sharding, TestRunner } from "effect/cluster"
import { Rpc } from "effect/rpc"
import { BrowserEntity } from "../src/index.ts"

class TooMany extends Schema.TaggedError<TooMany, { readonly brand: unique symbol }>()("TooMany", {
  limit: Schema.Int,
}) {}

const Counter = Entity.make("Counter", [
  Rpc.make("Add", { payload: { by: Schema.Int }, success: Schema.Int, error: TooMany }),
  Rpc.make("Watch", { success: Schema.Int, stream: true }),
  Rpc.make("Who", { success: Schema.String }),
])

const CounterLive = Counter.toLayer(
  Effect.gen(function* () {
    const address = yield* Entity.CurrentAddress
    const count = yield* SubscriptionRef.make(0)
    return Counter.of({
      Add: ({ payload }) =>
        Effect.flatMap(SubscriptionRef.get(count), (now) =>
          now + payload.by > 10
            ? Effect.fail(new TooMany({ limit: 10 }))
            : SubscriptionRef.updateAndGet(count, (n) => n + payload.by),
        ),
      Watch: () => SubscriptionRef.changes(count),
      Who: () => Effect.succeed(address.entityId),
    })
  }),
  { concurrency: "unbounded" },
)

const journey = Effect.gen(function* () {
  const client = yield* Counter.client
  const a = client("a")
  const b = client("b")
  const first = yield* a.Add({ by: 2 })
  const second = yield* a.Add({ by: 3 })
  const other = yield* b.Add({ by: 1 })
  const refused = yield* Effect.flip(a.Add({ by: 9 }))
  const watched = yield* a.Watch().pipe(Stream.take(1), Stream.runCollect)
  const who = yield* b.Who()
  return { first, second, other, refused: refused._tag, watched, who }
})

const expected = { first: 2, second: 5, other: 1, refused: "TooMany", watched: [5], who: "b" }

describe("one entity, two runtimes", () => {
  it.effect("runs on browser-entity", () =>
    Effect.map(
      Effect.provide(journey, CounterLive.pipe(Layer.provideMerge(BrowserEntity.layer))),
      (result) => expect(result).toEqual(expected),
    ),
  )

  it.live("runs on Effect Cluster's TestRunner", () =>
    Effect.map(
      Effect.provide(journey, CounterLive.pipe(Layer.provideMerge(TestRunner.layer))),
      (result) => expect(result).toEqual(expected),
    ),
  )
})

const Ticker = Entity.make("Ticker", [
  Rpc.make("Bump", { success: Schema.Int }),
  Rpc.make("Watch", { success: Schema.Int, stream: true }),
])

const TickerLive = Ticker.toLayer(
  Effect.gen(function* () {
    const count = yield* SubscriptionRef.make(0)
    return Ticker.of({
      Bump: () => SubscriptionRef.updateAndGet(count, (n) => n + 1),
      Watch: () => SubscriptionRef.changes(count),
    })
  }),
)

const watchedWhileBumped = Effect.gen(function* () {
  const ticker = (yield* Ticker.client)("t")
  const seen = yield* ticker.Watch().pipe(Stream.take(3), Stream.runCollect, Effect.forkScoped)
  yield* Effect.sleep("20 millis")
  yield* ticker.Bump().pipe(Effect.timeout("1 second"))
  yield* ticker.Bump().pipe(Effect.timeout("1 second"))
  return yield* Fiber.join(seen)
})

const blocked = (runtime: Layer.Layer<Sharding.Sharding>) =>
  Effect.map(
    Effect.provide(
      Effect.scoped(Effect.flip(watchedWhileBumped)),
      TickerLive.pipe(Layer.provideMerge(runtime)),
    ),
    (error) => expect(error._tag).toBe("TimeoutError"),
  )

describe("a Watch held open, at the default concurrency of 1, blocks the next call", () => {
  it.live("on browser-entity", () => blocked(BrowserEntity.layer))
  it.live("on Effect Cluster's TestRunner", () => blocked(TestRunner.layer))
})
