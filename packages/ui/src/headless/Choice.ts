import { Schema } from "effect"
import type { Held } from "spar"

export const Choice = Schema.Struct({ value: Schema.String, label: Schema.String })

export type Choice = typeof Choice.Type

export type Values = ReadonlyArray<string>

export const Values = Schema.Array(Schema.String)

export type Chosen = Held.Given<Values> | null

export const pressedAfter = (pressed: Values, value: string, several: boolean): Values => {
  if (pressed.includes(value)) return pressed.filter((other) => other !== value)

  return several ? [...pressed, value] : [value]
}
