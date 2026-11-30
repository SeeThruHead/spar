import { Array, Option, Schema } from "effect"
import type { Held } from "spar"

export const Choice = Schema.Struct({ value: Schema.String, label: Schema.String })

export type Choice = typeof Choice.Type

export const labelOf = (choices: ReadonlyArray<Choice>, value: string): string =>
  Option.match(
    Array.findFirst(choices, (choice) => choice.value === value),
    { onNone: () => "", onSome: (choice) => choice.label },
  )

export type Values = ReadonlyArray<string>

export const Values = Schema.Array(Schema.String)

export type Chosen = Held.Given<Values> | null

export const pressedAfter = (pressed: Values, value: string, several: boolean): Values => {
  if (pressed.includes(value)) return pressed.filter((other) => other !== value)

  return several ? [...pressed, value] : [value]
}
