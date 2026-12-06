import { Effect, Schema } from "effect"
import { Held, Part } from "spar"
import { monthTitle } from "../days.ts"
import type { OpenOptions } from "./disclosure.ts"
import { Opened, choosing, picker } from "./picker.ts"
import type { Shown } from "./picker.ts"

export { popup } from "./picker.ts"

export const MonthPickerInput = Schema.Struct({
  ...Opened.fields,
  month: Held.Given(Schema.String),
})

export type MonthPickerInput = typeof MonthPickerInput.Type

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
    formatted: (value) => monthTitle(value),
  })

  return {
    ...parts,
    value: held.value,
    month: choosing(held, parts.onClose),
    field: Part.forInput({ type: "hidden", name: options.name, value: held.value }),
  }
})
