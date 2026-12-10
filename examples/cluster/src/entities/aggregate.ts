import { Effect, Option, Ref, Schema, SubscriptionRef } from "effect"
import { KeyValueStore } from "effect/persistence"

export type Aggregate<S, E> = {
  readonly state: SubscriptionRef.SubscriptionRef<S>
  readonly decide: <Err>(
    decision: (state: S) => Effect.Effect<ReadonlyArray<E>, Err>,
  ) => Effect.Effect<S, Err>
}

export const aggregate = Effect.fnUntraced(function* <S, E, EI>(options: {
  readonly key: string
  readonly events: Schema.Codec<E, EI>
  readonly initial: S
  readonly evolve: (state: S, event: E) => S
}) {
  const kvs = yield* KeyValueStore.KeyValueStore
  const store = KeyValueStore.toSchemaStore(kvs, Schema.Array(options.events))
  const kept = yield* Effect.orDie(store.get(options.key))
  const past = Option.getOrElse(kept, (): ReadonlyArray<E> => [])
  const log = yield* Ref.make(past)
  const state = yield* SubscriptionRef.make(past.reduce(options.evolve, options.initial))

  const recorded = Effect.fnUntraced(function* <Err>(
    decision: (state: S) => Effect.Effect<ReadonlyArray<E>, Err>,
    now: S,
  ) {
    const events = yield* decision(now)
    const all = yield* Ref.updateAndGet(log, (before) => [...before, ...events])
    yield* Effect.orDie(store.set(options.key, all))
    const next = events.reduce(options.evolve, now)
    return [next, next] as const
  })

  const decide = <Err>(decision: (state: S) => Effect.Effect<ReadonlyArray<E>, Err>) =>
    SubscriptionRef.modifyEffect(state, (now) => recorded(decision, now))

  const aggregated: Aggregate<S, E> = { state, decide }
  return aggregated
})
