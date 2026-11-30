import type { Schema } from "effect"
import { PartOnTypeId, PartTypeId, isInputPart, isPart } from "./internal/parts.ts"
import type { InputPart as AnyInputPart, Part as AnyPart } from "./internal/parts.ts"
import * as Props from "./internal/props.ts"
import type { InputPartAttributes, PartAttributes } from "./jsx-runtime.ts"

export type Part = AnyPart

export type InputPart = AnyInputPart

export type Attributes = PartAttributes

export type InputAttributes = InputPartAttributes

export const make = (attributes: Attributes): Part => ({ [PartTypeId]: attributes })

export const forInput = (attributes: InputAttributes): InputPart => ({
  [PartTypeId]: attributes,
  [PartOnTypeId]: "input",
})

export const Part: Schema.declare<Part> = Props.kind(isPart, Props.named("part"))

export const InputPart: Schema.declare<InputPart> = Props.kind(
  isInputPart,
  Props.named("input part"),
)
