import { Effect, Schema } from "effect"
import { Held, Part } from "spar"
import type { OpenOptions } from "./disclosure.ts"
import { Span, noSpan } from "./picked.ts"
import { Opened, choosing, picker, spanFields } from "./picker.ts"
import type { Shown } from "./picker.ts"

export { popup } from "./picker.ts"

export const YearPickerInput = Schema.Struct({
  ...Opened.fields,
  year: Held.Given(Schema.String),
})

export type YearPickerInput = typeof YearPickerInput.Type

export const make = Effect.fnUntraced(function* (
  options: OpenOptions &
    Shown<string> & {
      readonly label: string
      readonly name: string
      readonly value: Held.Given<string> | null
    },
) {
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const parts = yield* picker({
    ...options,
    held,
    empty: "",
    isEmpty: (value) => value === "",
    formatted: (value) => value,
  })

  return {
    ...parts,
    value: held.value,
    year: choosing(held, parts.onClose),
    field: Part.forInput({ type: "hidden", name: options.name, value: held.value }),
  }
})

export const YearRangePickerInput = Schema.Struct({
  ...Opened.fields,
  years: Held.Given(Span),
})

export type YearRangePickerInput = typeof YearRangePickerInput.Type

export const makeRange = Effect.fnUntraced(function* (
  options: OpenOptions &
    Shown<Span> & {
      readonly label: string
      readonly name: string
      readonly value: Held.Given<Span> | null
    },
) {
  const held = yield* Held.make("value", Span, noSpan, options.value)
  const parts = yield* picker({
    ...options,
    held,
    empty: noSpan,
    isEmpty: ({ start }) => start === "",
    formatted: ({ start, end }) => `${start} – ${end}`,
  })

  return {
    ...parts,
    value: held.value,
    years: choosing(held, parts.onClose),
    ...spanFields(options.name, held.value),
  }
})
