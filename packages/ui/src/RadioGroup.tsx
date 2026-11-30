import { Schema } from "effect"
import { Form, Props } from "spar"
import { Choice } from "./headless/Choice.ts"
import * as Headless from "./headless/RadioGroup.ts"

export const RadioGroup = Props.view({
  id: Schema.String,
  label: Schema.String,
  field: Form.Field(Schema.String),
  choices: Schema.Array(Choice),
})(({ id, label, field, choices }) => (
  <div use={Headless.group(id, field)} class="spar-field">
    <span use={Headless.label(id)}>{label}</span>
    {choices.map((choice) => (
      <label key={choice.value} use={Headless.labelled(id, choice)} class="spar-check">
        <input use={Headless.input(id, field, choice)} />
        {choice.label}
      </label>
    ))}
    <p use={Headless.problem(id)} class="spar-problem">
      {field.error}
    </p>
  </div>
))
