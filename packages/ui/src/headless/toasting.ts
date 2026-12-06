import { Schema } from "effect"

export const Tone = Schema.Literals(["info", "success", "problem"])

export const Position = Schema.Literals([
  "top-left",
  "top-right",
  "top-center",
  "bottom-left",
  "bottom-right",
  "bottom-center",
])

export type Position = typeof Position.Type

export const positions: ReadonlyArray<Position> = Position.literals

const Millis = Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))

export const AutoClose = Schema.Union([Schema.Literal(false), Millis])

export type AutoClose = typeof AutoClose.Type

const content = {
  message: Schema.String,
  tone: Tone,
  data: Schema.optional(Schema.Json),
  position: Schema.optional(Position),
  priority: Schema.optional(Schema.Int),
  autoClose: Schema.optional(AutoClose),
}

export const Shown = Schema.Struct({ id: Schema.String, ...content })

export type Toast = typeof Shown.Type

export const Changes = Schema.Struct({
  id: Schema.String,
  message: Schema.optionalKey(Schema.String),
  tone: Schema.optionalKey(Tone),
  data: Schema.optionalKey(Schema.Json),
  position: Schema.optionalKey(Position),
  priority: Schema.optionalKey(Schema.Int),
  autoClose: Schema.optionalKey(AutoClose),
})

export type Changes = typeof Changes.Type

export const Settings = Schema.Struct({
  limit: Schema.Int.check(Schema.isGreaterThan(0)),
  position: Position,
  autoClose: AutoClose,
})

export type Settings = typeof Settings.Type

const Item = Schema.Struct({ sequence: Schema.Int, version: Schema.Int, toast: Shown })

type Item = typeof Item.Type

export const State = Schema.Struct({
  next: Schema.Int,
  settings: Settings,
  items: Schema.Array(Item),
})

export type State = typeof State.Type

export const defaults: Settings = { limit: 5, position: "bottom-right", autoClose: 6000 }

export const initial: State = { next: 0, settings: defaults, items: [] }

const holds = (state: State, id: string): boolean =>
  state.items.some(({ toast }) => toast.id === id)

export const positionOf = (toast: Toast, settings: Settings): Position =>
  toast.position ?? settings.position

const ranked = (one: Item, other: Item): number =>
  (other.toast.priority ?? 0) - (one.toast.priority ?? 0) || one.sequence - other.sequence

const rankedAt = (state: State, position: Position): ReadonlyArray<Item> =>
  state.items.filter(({ toast }) => positionOf(toast, state.settings) === position).toSorted(ranked)

const itemsShownAt = (state: State, position: Position): ReadonlyArray<Item> =>
  rankedAt(state, position).slice(0, state.settings.limit)

export const shownAt = (state: State, position: Position): ReadonlyArray<Toast> =>
  itemsShownAt(state, position).map(({ toast }) => toast)

export const shown = (state: State): ReadonlyArray<Toast> =>
  positions.flatMap((position) => shownAt(state, position))

export const queued = (state: State): ReadonlyArray<Toast> =>
  positions.flatMap((position) =>
    rankedAt(state, position)
      .slice(state.settings.limit)
      .map(({ toast }) => toast),
  )

export const closesAfter = (toast: Toast, settings: Settings): AutoClose =>
  toast.autoClose ?? settings.autoClose

export type Timer = { readonly key: string; readonly id: string; readonly after: number }

const timerOf = (item: Item, settings: Settings): ReadonlyArray<Timer> => {
  const after = closesAfter(item.toast, settings)
  if (after === false) return []

  return [{ key: `${item.toast.id} ${item.sequence} ${item.version}`, id: item.toast.id, after }]
}

export const timersOf = (state: State): ReadonlyArray<Timer> =>
  positions.flatMap((position) =>
    itemsShownAt(state, position).flatMap((item) => timerOf(item, state.settings)),
  )

export const started = (
  before: ReadonlyArray<Timer>,
  after: ReadonlyArray<Timer>,
): ReadonlyArray<Timer> => {
  const running = new Set(before.map(({ key }) => key))

  return after.filter(({ key }) => !running.has(key))
}

export const stopped = (
  before: ReadonlyArray<Timer>,
  after: ReadonlyArray<Timer>,
): ReadonlyArray<string> => started(after, before).map(({ key }) => key)

export const withShown = (state: State, toast: Toast): State =>
  holds(state, toast.id)
    ? state
    : {
        ...state,
        next: state.next + 1,
        items: [...state.items, { sequence: state.next, version: 0, toast }],
      }

export const withChanges = (state: State, changes: Changes): State => ({
  ...state,
  items: state.items.map((item) =>
    item.toast.id === changes.id
      ? { ...item, version: item.version + 1, toast: { ...item.toast, ...changes } }
      : item,
  ),
})

export const withHidden = (state: State, id: string): State => ({
  ...state,
  items: state.items.filter(({ toast }) => toast.id !== id),
})

export const withoutQueue = (state: State): State => {
  const kept = new Set(shown(state).map(({ id }) => id))

  return { ...state, items: state.items.filter(({ toast }) => kept.has(toast.id)) }
}
