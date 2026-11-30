import { Reactive } from "spar"
import type { Form } from "spar"
import { RadioGroupView, RadioView } from "./RadioGroupView.tsx"

export const RadioGroup = (props: {
  readonly id: string
  readonly label: string
  readonly field: Form.Field<string>
  readonly choices: ReadonlyArray<{ readonly value: string; readonly label: string }>
}) =>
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
  })
