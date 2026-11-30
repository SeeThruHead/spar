import { Schema } from "effect"
import { Form, Props } from "spar"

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
      <label for={id}>{label}</label>
      <output for={id}>{field.value}</output>
    </span>
    <input
      id={id}
      type="range"
      min={String(min)}
      max={String(max)}
      step={String(step)}
      aria-describedby={`${id}-problem`}
      {...Form.text(field)}
    />
    <p id={`${id}-problem`} class="spar-problem" role="alert">
      {field.error}
    </p>
  </div>
))
