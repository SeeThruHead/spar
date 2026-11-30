import { Schema } from "effect"
import { Form, Props } from "spar"
import { OptionView, SelectView } from "./Controls.tsx"

export const Select = Props.view({
  id: Schema.String,
  label: Schema.String,
  field: Form.Field(Schema.String),
  options: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
})((props) => SelectView({ ...props, options: props.options.map(OptionView) }))
