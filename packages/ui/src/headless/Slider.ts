import { Form, Part } from "spar"

export type Bounds = { readonly min: number; readonly max: number; readonly step: number }

export const input = (id: string, field: Form.Field<string>, bounds: Bounds): Part.InputPart =>
  Part.forInput({
    id,
    type: "range",
    min: String(bounds.min),
    max: String(bounds.max),
    step: String(bounds.step),
    "aria-describedby": `${id}-problem`,
    ...Form.text(field),
  })

export const shown = (id: string): Part.Part => Part.make({ for: id })
