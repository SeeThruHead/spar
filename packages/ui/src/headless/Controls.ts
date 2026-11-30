import { Form, Part } from "spar"
import type { Action } from "spar"
import { describedBy } from "./Field.ts"

export const button = (options: {
  readonly disabled: boolean
  readonly onPress: Action
}): Part.Part => Part.make({ type: "button", disabled: options.disabled, onClick: options.onPress })

export const submit = (options: { readonly busy: boolean }): Part.Part =>
  Part.make({ type: "submit", disabled: options.busy, "aria-busy": options.busy })

export const toggle = (options: { readonly on: boolean; readonly onToggle: Action }): Part.Part =>
  Part.make({
    type: "button",
    role: "switch",
    "aria-checked": options.on,
    onClick: options.onToggle,
  })

export const text = (id: string, type: string, field: Form.Field<string>): Part.InputPart =>
  Part.forInput({ id, type, "aria-describedby": describedBy(id), ...Form.text(field) })

export const select = (id: string, field: Form.Field<string>): Part.SelectPart =>
  Part.forSelect({ id, "aria-describedby": `${id}-problem`, ...Form.text(field) })

export const checkbox = (id: string, field: Form.Field<boolean>): Part.InputPart =>
  Part.forInput({
    id,
    type: "checkbox",
    "aria-describedby": `${id}-problem`,
    ...Form.checkbox(field),
  })
