import { Effect, Schema } from "effect"
import { Held, Part } from "spar"
import { dayText } from "../days.ts"
import type { OpenOptions } from "./disclosure.ts"
import { Opened, choosing, picker } from "./picker.ts"
import type { Shown } from "./picker.ts"

export { popup } from "./picker.ts"

export const DatePicker = Schema.Struct({
  ...Opened.fields,
  day: Held.Given(Schema.String),
})

export type DatePicker = typeof DatePicker.Type

export { dayText } from "../days.ts"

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
    formatted: (value) => dayText(value),
  })

  return {
    ...parts,
    value: held.value,
    day: choosing(held, parts.onClose),
    field: Part.forInput({ type: "hidden", name: options.name, value: held.value }),
  }
})
