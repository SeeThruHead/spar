import { Effect, Schema } from "effect"
import { Held, Part, Reactive } from "spar"
import { dayTitle } from "../days.ts"
import type { OpenOptions } from "./disclosure.ts"
import { Dates, settled } from "./Dates.ts"
import type { Settled } from "./Dates.ts"
import { Opened, choosing, picker } from "./picker.ts"

export { popup } from "./picker.ts"

export const DatePicker = Schema.Struct({
  ...Opened.fields,
  day: Held.Given(Schema.String),
  dates: Dates,
})

export type DatePicker = typeof DatePicker.Type

export const shownDay = (value: string, { locale, words }: Settled = settled()): string => {
  return value === "" ? words.pick : dayTitle(value, locale)
}

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly label: string
    readonly name: string
    readonly value: Held.Given<string> | null
    readonly dates?: Dates
  },
) {
  const dates = settled(options.dates)
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const parts = yield* picker({
    label: options.label,
    open: options.open,
    text: Reactive.map(held.value, (day) => shownDay(day, dates)),
  })

  return {
    ...parts,
    dates,
    value: held.value,
    day: choosing(held, parts.onClose),
    field: Part.forInput({ type: "hidden", name: options.name, value: held.value }),
  }
})
