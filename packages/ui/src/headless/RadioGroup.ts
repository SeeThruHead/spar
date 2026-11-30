import { Part, Reactive } from "spar"
import type { Form } from "spar"
import type { Choice } from "./Choice.ts"

type Field = Form.Field<string>

export const group = (id: string, field: Field): Part.Part =>
  Part.make({
    role: "radiogroup",
    "aria-labelledby": `${id}-label`,
    "aria-describedby": `${id}-problem`,
    "aria-invalid": field.invalid,
  })

export const label = (id: string): Part.Part => Part.make({ id: `${id}-label` })

export const problem = (id: string): Part.Part => Part.make({ id: `${id}-problem`, role: "alert" })

export const labelled = (id: string, choice: Choice): Part.Part =>
  Part.make({ for: `${id}-${choice.value}` })

export const input = (id: string, field: Field, choice: Choice): Part.Part =>
  Part.make({
    id: `${id}-${choice.value}`,
    type: "radio",
    name: field.name,
    value: choice.value,
    checked: Reactive.map(field.value, (picked) => picked === choice.value),
    onChange: field.change(choice.value),
    onBlur: field.touch,
  })
