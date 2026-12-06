import { Context, Effect, FiberMap, Layer, Random, Schema, Stream } from "effect"
import { Part, Reactive, Store } from "spar"
import {
  Changes,
  Settings,
  Shown,
  State,
  initial,
  positions,
  queued,
  shown,
  shownAt,
  started,
  stopped,
  timersOf,
  withChanges,
  withHidden,
  withShown,
  withoutQueue,
} from "./toasting.ts"
import type { AutoClose, Position, Timer, Toast } from "./toasting.ts"

export type { AutoClose, Changes, Position, Toast } from "./toasting.ts"

export { positions } from "./toasting.ts"

export type Showing = {
  readonly id?: string
  readonly message: string
  readonly tone?: Toast["tone"]
  readonly data?: Schema.Json
  readonly position?: Position
  readonly priority?: number
  readonly autoClose?: AutoClose
}

class ToastStore extends Store.Tag<ToastStore>()("spar/ui/ToastStore", {
  state: State,
  initialState: initial,
  actions: {
    configured: Store.action(Settings, (state: State, settings): State => ({
      ...state,
      settings,
    })),
    shown: Store.action(Shown, withShown),
    updated: Store.action(Changes, withChanges),
    hidden: Store.action(Schema.Struct({ id: Schema.String }), (state: State, { id }) =>
      withHidden(state, id),
    ),
    cleaned: Store.action(Schema.Struct({}), (state: State): State => ({ ...state, items: [] })),
    queueCleaned: Store.action(Schema.Struct({}), withoutQueue),
  },
  selectors: {
    showing: Store.selector(Schema.Array(Shown), shown),
    queued: Store.selector(Schema.Array(Shown), queued),
  },
}) {}

type Timers = readonly [ReadonlyArray<Timer>, ReadonlyArray<Timer>]

export class Toasts extends Context.Service<
  Toasts,
  {
    readonly showing: Reactive.Reactive<ReadonlyArray<Toast>>
    readonly queued: Reactive.Reactive<ReadonlyArray<Toast>>
    readonly at: (position: Position) => Reactive.Reactive<ReadonlyArray<Toast>>
    readonly show: (toast: Showing) => Effect.Effect<void>
    readonly update: (changes: Changes) => Effect.Effect<void>
    readonly dismiss: (id: string) => Effect.Effect<void>
    readonly clean: Effect.Effect<void>
    readonly cleanQueue: Effect.Effect<void>
  }
>()("spar/ui/Toasts") {
  static readonly layerWith = (settings: Partial<Settings>) =>
    Layer.effect(
      Toasts,
      Effect.gen(function* () {
        const store = yield* ToastStore
        const timers = yield* FiberMap.make<string>()
        const dismiss = (id: string) => store.commands.hidden({ id })
        const timed = ([before, after]: Timers) =>
          Effect.andThen(
            Effect.forEach(stopped(before, after), (key) => FiberMap.remove(timers, key), {
              discard: true,
            }),
            Effect.forEach(
              started(before, after),
              ({ key, id, after: wait }) =>
                FiberMap.run(timers, key, Effect.andThen(Effect.sleep(wait), dismiss(id)), {
                  onlyIfMissing: true,
                }),
              { discard: true },
            ),
          )

        yield* store.commands.configured({ ...initial.settings, ...settings })
        yield* Effect.forkScoped(
          store.state.changes.pipe(
            Stream.map(timersOf),
            Stream.scan<Timers, ReadonlyArray<Timer>>(
              (): Timers => [[], []],
              ([, last], now) => [last, now],
            ),
            Stream.runForEach(timed),
          ),
        )

        return Toasts.of({
          showing: store.select.showing,
          queued: store.select.queued,
          at: (position) => Reactive.map(store.state, (state) => shownAt(state, position)),
          show: Effect.fn("Toasts.show")(function* ({ id, tone = "info", ...toast }: Showing) {
            const made = yield* Random.nextIntBetween(0, Number.MAX_SAFE_INTEGER)

            yield* store.commands.shown({ ...toast, id: id ?? `toast-${made}`, tone })
          }),
          update: (changes) => store.commands.updated(changes),
          dismiss,
          clean: store.commands.cleaned({}),
          cleanQueue: store.commands.queueCleaned({}),
        })
      }),
    ).pipe(Layer.provide(ToastStore.layer))

  static readonly layer = Toasts.layerWith({})
}

export const make = Effect.gen(function* () {
  const { showing, at, dismiss } = yield* Toasts

  return {
    showing,
    at,
    positions,
    viewport: Part.make({
      role: "status",
      "aria-live": "polite",
      "aria-label": "Notifications",
    }),
    region: (position: Position): Part.Part =>
      Part.make({
        role: "status",
        "aria-live": "polite",
        "aria-label": `Notifications ${position.replace("-", " ")}`,
        "data-position": position,
      }),
    dismiss: (id: string): Part.Part => Part.make({ type: "button", onClick: dismiss(id) }),
  }
})
