import { Form } from "spar"

export const Slider = ({
  id,
  label,
  min,
  max,
  step,
  field,
}: {
  readonly id: string
  readonly label: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly field: Form.Field<string>
}) => (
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
)
