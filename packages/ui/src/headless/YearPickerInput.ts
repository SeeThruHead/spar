import { Effect, Schema } from "effect"
import { Held, Part } from "spar"
import type { OpenOptions } from "./disclosure.ts"
import { Opened, choosing, picker } from "./picker.ts"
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
