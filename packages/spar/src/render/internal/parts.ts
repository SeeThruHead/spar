import { Array, Predicate } from "effect"
import { toAction } from "./action.ts"
import { isEach } from "./given.ts"
import { hole } from "./live.ts"
import * as Diagnostics from "./said.ts"
import { whatIs } from "./whatIs.ts"

export const PartTypeId = "~spar/Part"

type Attributes = Readonly<Record<string, unknown>>

export const PartOnTypeId = "~spar/PartOn"

export type Part = { readonly [PartTypeId]: Attributes; readonly [PartOnTypeId]?: never }

export type PartOn<Tag extends string> = {
  readonly [PartTypeId]: Attributes
  readonly [PartOnTypeId]: Tag
}

export type InputPart = PartOn<"input">

type AnyPart = Part | PartOn<string>

const isAnyPart = (value: unknown): value is AnyPart => Predicate.hasProperty(value, PartTypeId)

export const isInputPart = (value: unknown): value is InputPart =>
  isAnyPart(value) && value[PartOnTypeId] === "input"

export const isPart = (value: unknown): value is Part =>
  isAnyPart(value) && value[PartOnTypeId] === undefined

const isLeftOut = (value: unknown): boolean => Predicate.isNullish(value) || value === false

const refused = (value: unknown): Error =>
  new Error(
    Diagnostics.text("SPAR_ATTRIBUTE_NOT_SET", {
      said: `use was given something it cannot be: ${whatIs(value)}.`,
    }),
  )

const disagreeing = (name: string): Error =>
  new Error(
    Diagnostics.text("SPAR_PARTS_DISAGREE", {
      said: `Two parts used on one element each set ${name}, to different values.`,
    }),
  )

const misplaced = (on: string, tag: string): Error =>
  new Error(
    Diagnostics.text("SPAR_ATTRIBUTE_NOT_SET", {
      said: `use was given a part for <${on}>, on <${tag}>.`,
    }),
  )

const attributesFor = (part: AnyPart, tag: string): Attributes => {
  const on = part[PartOnTypeId]
  if (on !== undefined && on !== tag) throw misplaced(on, tag)

  return part[PartTypeId]
}

const partsIn = (used: unknown, tag: string): ReadonlyArray<Attributes> => {
  if (isLeftOut(used)) return []
  if (isAnyPart(used)) return [attributesFor(used, tag)]
  if (Array.isArray(used)) return used.flatMap((each) => partsIn(each, tag))

  throw refused(used)
}

const isEvent = (name: string): boolean => /^on[A-Z]/.test(name)

const joinedByName: ReadonlySet<string> = new Set([
  "aria-controls",
  "aria-describedby",
  "aria-details",
  "aria-flowto",
  "aria-labelledby",
  "aria-owns",
])

type Values = ReadonlyArray<unknown>

const given = (values: Values): Values => values.filter(Predicate.isNotNullish)

const handlers = (values: Values): unknown => {
  const [only, ...others] = given(values)
  if (others.length === 0) return only

  return (event: Event): unknown => given(values).map((handler) => toAction(handler, event))
}

const words = (...values: Values): string | null => {
  const said = values.filter((value) => !isLeftOut(value) && value !== "").map(String)

  return said.length === 0 ? null : said.join(" ")
}

const styles = (values: Values): unknown => {
  const all = given(values)
  if (all.length < 2) return all[0]
  if (!all.every((value) => isEach("style", value))) throw disagreeing("style")

  return all.reduce((one, other) => Object.assign({}, one, other))
}

type Held = { readonly own: Values; readonly parts: Values }

const agreed = (name: string, { own, parts }: Held): unknown => {
  if (own.length > 0) return own[0]
  if (Array.dedupeWith(parts, Object.is).length > 1) throw disagreeing(name)

  return parts[0]
}

const joined = (name: string, held: Held): unknown => {
  const values = [...held.parts, ...held.own]
  if (isEvent(name)) return handlers(values)
  if (name === "ref") return given(values)
  if (name === "style") return styles(values)
  if (joinedByName.has(name)) return hole(given(values), words)

  return agreed(name, held)
}

const valuesOf = (name: string, from: ReadonlyArray<Attributes>): Values =>
  from.filter((attributes) => name in attributes).map((attributes) => attributes[name])

export const withParts = (props: Attributes, tag: string): Attributes => {
  const parts = partsIn(props["use"], tag)
  const own = Object.fromEntries(Object.entries(props).filter(([name]) => name !== "use"))
  const names = Array.dedupe([...parts.flatMap(Object.keys), ...Object.keys(own)])

  return Object.fromEntries(
    names.map((name) => [
      name,
      joined(name, { own: valuesOf(name, [own]), parts: valuesOf(name, parts) }),
    ]),
  )
}
