import { Effect, Schema } from "effect"
import { Held, Part, Reactive } from "spar"
import { dayTitle } from "../days.ts"
import type { OpenOptions } from "./disclosure.ts"
import { Opened, choosing, picker } from "./picker.ts"
import { DateRange, noDays } from "./RangeCalendar.ts"

export { popup } from "./picker.ts"

export const DateRangePicker = Schema.Struct({
  ...Opened.fields,
  days: Held.Given(DateRange),
})

export type DateRangePicker = typeof DateRangePicker.Type

export const shownRange = ({ start, end }: DateRange): string =>
  start === "" ? "Pick dates" : `${dayTitle(start)} to ${dayTitle(end)}`

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly label: string
    readonly name: string
    readonly value: Held.Given<DateRange> | null
  },
) {
  const held = yield* Held.make("value", DateRange, noDays, options.value)
  const parts = yield* picker({
    label: options.label,
    open: options.open,
    text: Reactive.map(held.value, shownRange),
  })

  return {
    ...parts,
    value: held.value,
    days: choosing(held, parts.onClose),
    start: Part.forInput({
      type: "hidden",
      name: `${options.name}-start`,
      value: Reactive.map(held.value, ({ start }) => start),
    }),
    end: Part.forInput({
      type: "hidden",
      name: `${options.name}-end`,
      value: Reactive.map(held.value, ({ end }) => end),
    }),
  }
})
