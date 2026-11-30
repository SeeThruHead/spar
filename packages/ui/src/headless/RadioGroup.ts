import { Part, Reactive } from "spar"
import type { Form } from "spar"
import type { Choice } from "./Choice.ts"

export const make = (options: {
  readonly id: string
  readonly field: Form.Field<string>
  readonly choices: ReadonlyArray<Choice>
}) => ({
  group: Part.make({
    role: "radiogroup",
    "aria-labelledby": `${options.id}-label`,
    "aria-describedby": `${options.id}-problem`,
    "aria-invalid": options.field.invalid,
  }),
  label: Part.make({ id: `${options.id}-label` }),
  problem: Part.make({ id: `${options.id}-problem`, role: "alert" }),
  choices: options.choices.map((choice) => ({
    ...choice,
    label: choice.label,
    labelled: Part.make({ for: `${options.id}-${choice.value}` }),
    input: Part.make({
      id: `${options.id}-${choice.value}`,
      type: "radio",
      name: options.field.name,
      value: choice.value,
      checked: Reactive.map(options.field.value, (picked) => picked === choice.value),
      onChange: options.field.change(choice.value),
      onBlur: options.field.touch,
    }),
  })),
})
