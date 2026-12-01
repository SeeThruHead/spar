import { Effect, Schema } from "effect"
import { Held, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { isUnbroken, settled } from "./Dates.ts"
import type { Dates } from "./Dates.ts"
import { month } from "./month.ts"

export const DateRange = Schema.Struct({ start: Schema.String, end: Schema.String })

export type DateRange = typeof DateRange.Type

export const noDays: DateRange = { start: "", end: "" }

export const ordered = (one: string, other: string): DateRange =>
  one <= other ? { start: one, end: other } : { start: other, end: one }

const Picking = Schema.Struct({ from: Schema.String, to: Schema.String })

const notPicking = { from: "", to: "" }

export const make = Effect.fnUntraced(function* (options: {
  readonly label: string
  readonly autoFocus: boolean
  readonly dates?: Dates
  readonly value: Held.Given<DateRange> | null
}) {
  const held = yield* Held.make("value", DateRange, noDays, options.value)
  const picking = yield* UiState.make("picking", Picking, notPicking)
  const seen = yield* Reactive.zip(picking, held.value)
  const dates = settled(options.dates)
  const reaches = (from: string, day: string): boolean => {
    const { start, end } = ordered(from, day)

    return from !== "" && isUnbroken(start, end, dates)
  }
  const picked = (day: string): Action =>
    Effect.map(picking.get, ({ from }) =>
      reaches(from, day)
        ? [UiState.set(picking, notPicking), held.ask(ordered(from, day), "choose")]
        : UiState.set(picking, { from: day, to: day }),
    )
  const passed = (day: string): Action =>
    Effect.map(picking.get, ({ from, to }) =>
      to !== day && reaches(from, day) ? UiState.set(picking, { from, to: day }) : [],
    )
  const range = Reactive.map(seen, ([{ from, to }, value]) =>
    from === "" ? value : ordered(from, to),
  )
  const parts = yield* month({
    label: options.label,
    several: true,
    dates,
    range: Reactive.map(range, ({ start, end }) => ({ from: start, to: end })),
    autoFocus: options.autoFocus,
    onPick: picked,
    onSeen: passed,
  })

  return { ...parts, value: held.value }
})
