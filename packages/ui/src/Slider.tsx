import { Schema } from "effect"
import { Form, Props } from "spar"
import * as Field from "./headless/Field.ts"
import * as Headless from "./headless/Slider.ts"

export const Slider = Props.view({
  id: Schema.String,
  label: Schema.String,
  min: Schema.Finite,
  max: Schema.Finite,
  step: Schema.Finite,
  field: Form.Field(Schema.String),
})(({ id, label, min, max, step, field }) => (
  <div class="spar-field spar-slider">
    <span class="spar-slider-head">
      <label use={Field.label(id)}>{label}</label>
      <output use={Headless.shown(id)}>{field.value}</output>
    </span>
    <input use={Headless.input(id, field, { min, max, step })} />
    <p use={Field.problem(id)} class="spar-problem">
      {field.error}
    </p>
  </div>
))
