import { Effect, Schema } from "effect"
import { Held, Part, Reactive } from "spar"
import { dayText } from "../days.ts"
import type { OpenOptions } from "./disclosure.ts"
import { Opened, choosing, picker } from "./picker.ts"
import type { Shown } from "./picker.ts"
import { DateRange, noDays } from "./RangeCalendar.ts"

export { popup } from "./picker.ts"

export const DateRangePicker = Schema.Struct({
  ...Opened.fields,
  days: Held.Given(DateRange),
})

export type DateRangePicker = typeof DateRangePicker.Type

export const rangeText = ({ start, end }: DateRange, locale = "en-US"): string =>
  `${dayText(start, locale)} – ${dayText(end, locale)}`

export const make = Effect.fnUntraced(function* (
  options: OpenOptions &
    Shown<DateRange> & {
      readonly label: string
      readonly name: string
      readonly value: Held.Given<DateRange> | null
    },
) {
  const held = yield* Held.make("value", DateRange, noDays, options.value)
  const parts = yield* picker({
    ...options,
    held,
    empty: noDays,
    isEmpty: ({ start }) => start === "",
    formatted: (value) => rangeText(value),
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
