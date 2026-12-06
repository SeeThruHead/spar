import { Effect, Schema } from "effect"
import { Held, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { month, pagingOf } from "./month.ts"
import type { Bounds, Paging } from "./month.ts"

export const DateRange = Schema.Struct({ start: Schema.String, end: Schema.String })

export type DateRange = typeof DateRange.Type

export const noDays: DateRange = { start: "", end: "" }

export const ordered = (one: string, other: string): DateRange =>
  one <= other ? { start: one, end: other } : { start: other, end: one }

const Picking = Schema.Struct({ from: Schema.String, to: Schema.String })

const notPicking = { from: "", to: "" }

export const make = Effect.fnUntraced(function* (
  options: Paging & {
    readonly label: string
    readonly autoFocus: boolean
    readonly value: Held.Given<DateRange> | null
    readonly bounds?: Bounds
  },
) {
  const held = yield* Held.make("value", DateRange, noDays, options.value)
  const picking = yield* UiState.make("picking", Picking, notPicking)
  const seen = yield* Reactive.zip(picking, held.value)
  const picked = (day: string): Action =>
    Effect.map(picking.get, ({ from }) =>
      from === ""
        ? UiState.set(picking, { from: day, to: day })
        : [UiState.set(picking, notPicking), held.ask(ordered(from, day), "choose")],
    )
  const passed = (day: string): Action =>
    Effect.map(picking.get, ({ from, to }) =>
      from === "" || to === day ? [] : UiState.set(picking, { from, to: day }),
    )
  const range = Reactive.map(seen, ([{ from, to }, value]) =>
    from === "" ? value : ordered(from, to),
  )
  const parts = yield* month({
    ...pagingOf(options),
    label: options.label,
    several: true,
    bounds: options.bounds ?? {},
    range: Reactive.map(range, ({ start, end }) => ({ from: start, to: end })),
    autoFocus: options.autoFocus,
    onPick: picked,
    onSeen: passed,
  })

  return { ...parts, value: held.value }
})
