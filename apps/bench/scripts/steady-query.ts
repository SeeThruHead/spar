import { Effect, Layer, Ref, Schema } from "effect"
import { SecureRandom } from "effect/crypto"
import { Query, State } from "spar"

const Point = Schema.Struct({ x: Schema.Finite, y: Schema.Finite })

const Piece = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  at: Point,
  outline: Schema.Array(Point),
})

const Plan = Schema.Struct({ revision: Schema.Int, pieces: Schema.Array(Piece) })

type Plan = typeof Plan.Type

const planOf = (revision: number): Plan => ({
  revision,
  pieces: Array.from({ length: 800 }, (_, index) => ({
    id: `piece-${index}`,
    name: `A piece of furniture, number ${index}`,
    at: { x: index * 1.5, y: index * 2.5 },
    outline: Array.from({ length: 8 }, (_point, corner) => ({
      x: corner * 100.25,
      y: corner * 50.5,
    })),
  })),
})

const answers = Ref.makeUnsafe<Effect.Effect<Plan>>(Effect.succeed(planOf(1)))

const common = {
  input: Schema.Void,
  success: Plan,
  failure: Schema.Never,
  load: () => Effect.flatten(Ref.get(answers)),
}

class ByReference extends Query.Tag<ByReference>()("bench/steady/ByReference", common) {}

class ByRevision extends Query.Tag<ByRevision>()("bench/steady/ByRevision", {
  ...common,
  revision: ({ revision }: Plan) => revision,
}) {}

const layer = Layer.mergeAll(ByReference.live, ByRevision.live).pipe(
  Layer.provideMerge(SecureRandom.layerWebCrypto),
  Layer.provideMerge(State.layer),
)

const rounds = 60

const median = (times: ReadonlyArray<number>): number =>
  times.toSorted((one, other) => one - other)[Math.floor(times.length / 2)] ?? 0

const settled = <E>(handle: Query.Handle<Plan, E>): Effect.Effect<void> =>
  Effect.flatMap(handle.result.get, (result) =>
    result.waiting ? Effect.andThen(Effect.yieldNow, settled(handle)) : Effect.void,
  )

const timed = Effect.fnUntraced(function* (
  label: string,
  handle: Query.Handle<Plan, never>,
  answer: Effect.Effect<Plan>,
) {
  yield* Ref.set(answers, answer)
  yield* Effect.andThen(handle.refetch, settled(handle))

  const times = yield* Effect.forEach(Array.from({ length: rounds }), () =>
    Effect.gen(function* () {
      const start = performance.now()

      yield* Effect.andThen(handle.refetch, settled(handle))

      return performance.now() - start
    }),
  )

  yield* Effect.sync(() => console.log(`${label}: ${median(times).toFixed(2)} ms a poll`))
})

const same = planOf(1)
const made = Array.from({ length: rounds + 1 }, () => planOf(1))
const turn = Ref.makeUnsafe(0)

const fresh = Effect.map(
  Ref.getAndUpdate(turn, (now) => (now + 1) % made.length),
  (index): Plan => made[index] ?? same,
)

const program = Effect.gen(function* () {
  const byReference = yield* ByReference.ask()
  const byRevision = yield* ByRevision.ask()

  yield* Effect.sync(() =>
    console.log(`a plan of ${Math.round(JSON.stringify(same).length / 1024)} KB`),
  )
  yield* timed("the same object", byReference, Effect.succeed(same))
  yield* timed("an equal object of the same revision", byRevision, fresh)
  yield* timed("an equal object, with no revision to tell", byReference, fresh)
})

await Effect.runPromise(Effect.scoped(Effect.provide(program, layer)))
