import { Query, Reactive, UiState } from "spar"
import { Clock, Effect, Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import type { Duration } from "effect"

const Run = Schema.Struct({ run: Schema.Int, at: Schema.Finite })

type Run = typeof Run.Type

const Timed = Schema.Struct({ startedAt: Schema.Finite, endedAt: Schema.Finite })

type Timed = typeof Timed.Type

const scale = 900

const taking = (time: Duration.Input) =>
  Effect.fnUntraced(function* () {
    const startedAt = yield* Clock.currentTimeMillis

    yield* Effect.sleep(time)

    const endedAt = yield* Clock.currentTimeMillis

    return { startedAt, endedAt }
  })

const timed = { input: Run, success: Timed, failure: Schema.Never } as const

class ProfileQuery extends Query.Tag<ProfileQuery>()("site/demo/Profile", {
  ...timed,
  load: taking("400 millis"),
}) {}

class OrdersQuery extends Query.Tag<OrdersQuery>()("site/demo/Orders", {
  ...timed,
  load: taking("600 millis"),
}) {}

class SuggestionsQuery extends Query.Tag<SuggestionsQuery>()("site/demo/Suggestions", {
  ...timed,
  load: taking("300 millis"),
}) {}

export const queries = Layer.mergeAll(ProfileQuery.live, OrdersQuery.live, SuggestionsQuery.live)

const percent = (millis: number): string => `${Math.min(Math.max((millis / scale) * 100, 0), 100)}%`

const LoadRow = Effect.fn("LoadRow")(
  function* ({
    value,
    run,
    name,
    note,
    status,
  }: {
    readonly name: string
    readonly note: string
    readonly status: Reactive.Reactive<string>
    readonly value: Reactive.Reactive<Timed | null>
    readonly run: Reactive.Reactive<Run | null>
  }) {
    const seen = yield* Reactive.zip(value, run)
    const span = Reactive.map(seen, ([timedNow, runNow]) =>
      timedNow === null || runNow === null
        ? { left: 0, width: 0 }
        : {
            left: timedNow.startedAt - runNow.at,
            width: timedNow.endedAt - timedNow.startedAt,
          },
    )

    return {
      name,
      note,
      status,
      took: Reactive.map(span, (now) => (now.width === 0 ? "" : `${now.width} ms`)),
      left: Reactive.map(span, (now) => percent(now.left)),
      width: Reactive.map(span, (now) => percent(now.width)),
    }
  },
  Effect.map((props) => (
    <li class="load-row" data-status={props.status}>
      <span class="load-name">{props.name}</span>
      <span class="load-note">{props.note}</span>
      <span class="load-track">
        <span class="load-bar" style={{ marginInlineStart: props.left, inlineSize: props.width }} />
      </span>
      <output class="load-took" aria-label={`${props.name} took`}>
        {props.took}
      </output>
    </li>
  )),
)

const endOf = (found: Timed | null): number => found?.endedAt ?? 0

const statusIn = (result: AsyncResult.AsyncResult<Timed>): string =>
  result.waiting
    ? "loading"
    : AsyncResult.match(result, {
        onInitial: () => "waiting",
        onFailure: () => "failed",
        onSuccess: () => "loaded",
      })

const shownOf = (handle: Query.Handle<Timed, never>) => ({
  status: Reactive.map(handle.result, statusIn),
  value: Query.valueOf(handle),
})

const told = (run: Run | null, ends: ReadonlyArray<number>): string => {
  if (run === null) return "Nothing loaded yet"
  if (ends.some((end) => end === 0)) return "Loading"

  return `Three requests that take 1,300 ms between them were done ${Math.max(...ends) - run.at} ms after the press.`
}

export const Loads = Effect.fn("Loads")(
  function* () {
    const run = yield* UiState.make("run", Schema.NullOr(Run), null)
    const asked = Reactive.map(run, Option.fromNullOr)
    const profile = yield* Effect.map(ProfileQuery.ask(asked), shownOf)
    const orders = yield* Effect.map(OrdersQuery.ask(asked), shownOf)
    const whenProfiled = yield* Reactive.zip(profile.value, run)
    const suggestions = yield* Effect.map(
      SuggestionsQuery.ask(
        Reactive.map(whenProfiled, ([found, now]) =>
          found === null ? Option.none<Run>() : Option.fromNullOr(now),
        ),
      ),
      shownOf,
    )
    const first = yield* Reactive.zip(profile.value, orders.value)
    const last = yield* Reactive.zip(suggestions.value, run)
    const ends = yield* Reactive.zip(first, last)

    return {
      profile,
      orders,
      suggestions,
      run,
      summary: Reactive.map(ends, ([[profiled, ordered], [suggested, now]]) =>
        told(now, [endOf(profiled), endOf(ordered), endOf(suggested)]),
      ),
      onRun: Effect.gen(function* () {
        const at = yield* Clock.currentTimeMillis
        const before = yield* run.get

        yield* UiState.set(run, { run: (before?.run ?? 0) + 1, at })
      }),
    }
  },
  Effect.map(({ profile, orders, suggestions, run, summary, onRun }) => (
    <section class="demo" aria-label="Live example: three requests">
      <p class="demo-label">Live example</p>
      <p>
        <button type="button" class="spar-button spar-primary" onClick={onRun}>
          Load the page
        </button>
      </p>
      <ul class="loads">
        <LoadRow name="Profile" note="needs nothing" {...profile} run={run} />
        <LoadRow name="Orders" note="needs nothing" {...orders} run={run} />
        <LoadRow name="Suggestions" note="needs the profile" {...suggestions} run={run} />
      </ul>
      <p>
        <output aria-label="What happened">{summary}</output>
      </p>
      <p class="hint">
        The profile and the orders start together. The suggestions need the profile, so they start
        when it lands and not before. Nothing in the component says when to fetch. Turn on the
        devtools in the top bar and press again to see the same thing as a trace.
      </p>
    </section>
  )),
)
