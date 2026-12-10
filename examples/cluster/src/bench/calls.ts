import { Clock, Effect, Layer, SubscriptionRef } from "effect"
import { TestRunner } from "effect/cluster"
import { BrowserEntity } from "browser-entity"
import { Counter, CounterLive } from "../entities/Counter.ts"

export type Timing = {
  readonly name: string
  readonly calls: number
  readonly p50: number
  readonly p99: number
  readonly mean: number
}

const warmup = 2000

const batch = 200

const batches = 300

const percentile = (sorted: ReadonlyArray<number>, at: number): number =>
  sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * at))] ?? 0

const timed = Effect.fnUntraced(function* (call: Effect.Effect<unknown>) {
  const start = yield* Clock.currentTimeNanos
  yield* Effect.replicateEffect(call, batch, { discard: true })
  const end = yield* Clock.currentTimeNanos
  return Number(end - start) / 1000 / batch
})

const measure = Effect.fnUntraced(function* (name: string, call: Effect.Effect<unknown>) {
  yield* Effect.replicateEffect(call, warmup, { discard: true })
  const micros = yield* Effect.replicateEffect(timed(call), batches)
  const sorted = micros.toSorted((a, b) => a - b)
  const timing: Timing = {
    name,
    calls: batch * batches,
    p50: percentile(sorted, 0.5),
    p99: percentile(sorted, 0.99),
    mean: sorted.reduce((total, value) => total + value, 0) / sorted.length,
  }
  return timing
})

const throughEntity = Effect.fnUntraced(function* (name: string) {
  const counter = (yield* Counter.client)("bench")
  return yield* measure(name, counter.Add({ by: 1 }).pipe(Effect.orDie))
})

export const all = Effect.gen(function* () {
  const ref = yield* SubscriptionRef.make(0)
  const plain = yield* measure(
    "SubscriptionRef.updateAndGet",
    SubscriptionRef.updateAndGet(ref, (n) => n + 1),
  )
  const local = yield* Effect.scoped(
    Effect.provide(
      throughEntity("browser-entity Counter.Add"),
      CounterLive.pipe(Layer.provideMerge(BrowserEntity.layer)),
    ),
  )
  const cluster = yield* Effect.scoped(
    Effect.provide(
      throughEntity("Effect Cluster (TestRunner) Counter.Add"),
      CounterLive.pipe(Layer.provideMerge(TestRunner.layer)),
    ),
  )
  return [plain, local, cluster]
})
