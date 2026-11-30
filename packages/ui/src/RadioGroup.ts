import { Schema } from "effect"
import { Form, Props, Reactive } from "spar"
import { RadioGroupView, RadioView } from "./RadioGroupView.tsx"

export const RadioGroup = Props.view({
  id: Schema.String,
  label: Schema.String,
  field: Form.Field(Schema.String),
  choices: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
})((props) =>
  RadioGroupView({
    id: props.id,
    label: props.label,
    field: props.field,
    radios: props.choices.map(({ value, label }) =>
      RadioView({
        id: `${props.id}-${value}`,
        name: props.field.name,
        value,
        label,
        checked: Reactive.map(props.field.value, (picked) => picked === value),
        onPick: props.field.change(value),
        onLeave: props.field.touch,
      }),
    ),
  }),
)
