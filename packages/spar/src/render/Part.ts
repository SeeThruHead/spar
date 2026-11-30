import type { Schema } from "effect"
import { PartTypeId, isPart } from "./internal/parts.ts"
import type { Part as AnyPart } from "./internal/parts.ts"
import * as Props from "./internal/props.ts"
import type { PartAttributes } from "./jsx-runtime.ts"

export type Part = AnyPart

export type Attributes = PartAttributes

export const make = (attributes: Attributes): Part => ({ [PartTypeId]: attributes })

export const Part: Schema.declare<Part> = Props.kind(isPart, Props.named("part"))
