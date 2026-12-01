import { Effect, Schema } from "effect"
import { Held, Part, Reactive } from "spar"
import { dayTitle } from "../days.ts"
import type { OpenOptions } from "./disclosure.ts"
import { Dates, settled } from "./Dates.ts"
import type { Settled } from "./Dates.ts"
import { Opened, choosing, picker } from "./picker.ts"
import { DateRange, noDays } from "./RangeCalendar.ts"

export { popup } from "./picker.ts"

export const DateRangePicker = Schema.Struct({
  ...Opened.fields,
  days: Held.Given(DateRange),
  dates: Dates,
})

export type DateRangePicker = typeof DateRangePicker.Type

export const shownRange = (
  { start, end }: DateRange,
  { locale, words }: Settled = settled(),
): string => {
  if (start === "") return words.pickRange

  return `${dayTitle(start, locale)} ${words.to} ${dayTitle(end, locale)}`
}

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly label: string
    readonly name: string
    readonly value: Held.Given<DateRange> | null
    readonly dates?: Dates
  },
) {
  const dates = settled(options.dates)
  const held = yield* Held.make("value", DateRange, noDays, options.value)
  const parts = yield* picker({
    label: options.label,
    open: options.open,
    text: Reactive.map(held.value, (range) => shownRange(range, dates)),
  })

  return {
    ...parts,
    dates,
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
