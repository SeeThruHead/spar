import { Array, Option, Predicate, Schema } from "effect"
import type { Held } from "spar"

export const Choice = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  group: Schema.optionalKey(Schema.String),
  disabled: Schema.optionalKey(Schema.Boolean),
})

export type Choice = typeof Choice.Type

export const isOff = (choice: Choice): boolean => choice.disabled === true

export const labelOf = (choices: ReadonlyArray<Choice>, value: string): string =>
  Option.match(
    Array.findFirst(choices, (choice) => choice.value === value),
    { onNone: () => "", onSome: (choice) => choice.label },
  )

export type Group<A> = { readonly label: string; readonly choices: ReadonlyArray<A> }

export const groupsOf = <A extends Choice>(choices: ReadonlyArray<A>): ReadonlyArray<Group<A>> =>
  Array.dedupe(choices.map(({ group = "" }) => group)).map((label) => ({
    label,
    choices: choices.filter(({ group = "" }) => group === label),
  }))

export const inGroups = <A extends Choice>(choices: ReadonlyArray<A>): ReadonlyArray<A> =>
  groupsOf(choices).flatMap((group) => group.choices)

export type Filter = (choice: Choice, typed: string) => boolean

export const Filter: Schema.declare<Filter> = Schema.declare((value): value is Filter =>
  Predicate.isFunction(value),
)

export const folded = (text: string, locale: string): string =>
  text
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase(locale)

export const containing =
  (locale: string): Filter =>
  (choice, typed) =>
    folded(choice.label, locale).includes(folded(typed.trim(), locale))

export type Values = ReadonlyArray<string>

export const Values = Schema.Array(Schema.String)

export type Chosen = Held.Given<Values> | null

export const pressedAfter = (pressed: Values, value: string, several: boolean): Values => {
  if (pressed.includes(value)) return pressed.filter((other) => other !== value)

  return several ? [...pressed, value] : [value]
}

export const valuesOf = (value: string): Values => (value === "" ? [] : [value])
