import { Effect, Formatter, Function, Layer, Match, Option, Schedule, Schema, Stream } from "effect"
import { SecureRandom } from "effect/crypto"
import { FetchHttpClient } from "effect/http"
import { RpcClient, RpcSerialization } from "effect/rpc"
import * as Devtools from "spar/devtools"
import * as Spans from "spar/devtools/spans"
import { Diagnostics } from "spar"
import type { Store } from "spar"
import { Ask, PageRpcs } from "./protocol.ts"
import type { Command, Snapshot } from "./protocol.ts"

const snapshotOf = (store: Store.Inspected): Effect.Effect<Snapshot> =>
  Effect.all({
    store: Effect.succeed(store.key),
    state: Effect.map(store.state.get, (state) => Formatter.formatJson(state, { space: 2 })),
    log: store.log.get,
    actions: Effect.sync(() =>
      store.actions().map(({ name, schema }) => ({
        name,
        payload: Schema.decodeUnknownSync(Schema.Json)(Schema.toJsonSchemaDocument(schema)),
      })),
    ),
    viewing: store.viewing.get,
  })

const changesOf = (store: Store.Inspected): Stream.Stream<void> =>
  Stream.mergeAll([store.state.changes, store.log.changes, store.viewing.changes], {
    concurrency: "unbounded",
  }).pipe(Stream.map(Function.constVoid))

type OfStore = Extract<Ask, { readonly store: string }>

const done = (
  store: Store.Inspected,
  ask: OfStore,
): Effect.Effect<void, { readonly message: string }> =>
  Match.valueTags(ask, {
    TravelTo: ({ seq }) => store.travelTo(seq),
    Run: ({ action, payload }) => store.run(action, payload),
    Load: ({ entries }) => store.load(entries),
  })

const refused = (name: string) => ({
  message: Diagnostics.text("SPAR_TOOL_NO_UI_STATE", {
    said: `There is no UI state called ${name} there, or the value does not fit its Schema.`,
  }),
})

const Located = Schema.Struct({ href: Schema.String })

const keptUp = <A, E, R>(what: string, work: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
  work.pipe(
    Effect.tapError((cause) => Effect.logDebug(`The devtools link stopped ${what}`, cause)),
    Effect.retry(Schedule.spaced("2 seconds")),
  )

const link = Effect.gen(function* () {
  const registry = yield* Devtools.Registry
  const server = yield* RpcClient.make(PageRpcs)
  const spans = yield* Effect.serviceOption(Spans.SpanBuffer)
  const random = yield* SecureRandom.SecureRandom
  const pageId = yield* random.uuidV7()
  const address = Option.getOrElse(
    Option.map(
      Schema.decodeOption(Located)(Reflect.get(globalThis, "location")),
      (found) => found.href,
    ),
    () => "",
  )
  const report = Effect.gen(function* () {
    const stores = yield* Effect.flatMap(registry.stores.get, Effect.forEach(snapshotOf))
    const ui = registry.uiState()

    yield* server.Report({
      page: {
        id: pageId,
        address,
        stores,
        ui,
        moments: yield* registry.moments.get,
        viewing: yield* registry.viewing.get,
        branches: yield* registry.branches.get,
        components: Devtools.components(ui).slice(-200),
        spans: Option.toArray(spans).flatMap((buffer) => buffer.recent().slice(-500)),
      },
    })
  })
  const onStore = (ask: OfStore) =>
    Effect.flatMap(registry.stores.get, (stores) =>
      Effect.fromNullishOr(stores.find((each) => each.key === ask.store)).pipe(
        Effect.mapError(() => ({
          message: Diagnostics.text("SPAR_TOOL_NO_STORE", {
            said: `There is no store called ${ask.store}.`,
          }),
        })),
        Effect.flatMap((store) => done(store, ask)),
      ),
    )
  const setUiState = (ask: typeof Ask.cases.SetUi.Type) =>
    registry.setUi(ask.path, ask.name, ask.value) ? Effect.void : Effect.fail(refused(ask.name))
  const carried = (ask: Ask): Effect.Effect<void, { readonly message: string }> =>
    Ask.match(ask, {
      Rewind: ({ seq }) => registry.travelTo(seq),
      Fork: () => registry.fork,
      SwitchTo: ({ branch }) => registry.switchTo(branch),
      Step: ({ by }) => registry.step(by),
      SetUi: setUiState,
      TravelTo: onStore,
      Run: onStore,
      Load: onStore,
    })

  const carryOut = Effect.fnUntraced(function* ({ id, ask }: Command) {
    const problem = yield* carried(ask).pipe(
      Effect.as(null),
      Effect.catch((failed) => Effect.succeed(failed.message)),
    )

    yield* report
    yield* server.Outcome({ id, problem })
  })

  const reporting = registry.stores.changes.pipe(
    Stream.switchMap((stores) =>
      Stream.mergeAll(
        [
          ...stores.map(changesOf),
          Stream.map(registry.moments.changes, Function.constVoid),
          Stream.map(registry.viewing.changes, Function.constVoid),
          Stream.map(registry.branches.changes, Function.constVoid),
        ],
        { concurrency: "unbounded" },
      ),
    ),
    Stream.debounce("20 millis"),
    Stream.runForEach(() => report),
  )

  yield* Effect.forkScoped(keptUp("reporting", reporting), { startImmediately: true })
  yield* Effect.forkScoped(
    keptUp("taking commands", Stream.runForEach(server.Commands({ page: pageId }), carryOut)),
    { startImmediately: true },
  )
})

export const layer = (options: {
  readonly url: string
}): Layer.Layer<never, never, Devtools.Registry> =>
  Layer.effectDiscard(link).pipe(
    Layer.provide(RpcClient.layerProtocolHttp({ url: `${options.url}/page` })),
    Layer.provide(RpcSerialization.layerNdjson),
    Layer.provide(FetchHttpClient.layer),
    Layer.provide(SecureRandom.layerWebCrypto),
  )
