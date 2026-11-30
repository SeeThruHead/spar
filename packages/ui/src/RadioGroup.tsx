import { Schema } from "effect"
import { Form, Props, Reactive } from "spar"

export const RadioGroup = Props.view({
  id: Schema.String,
  label: Schema.String,
  field: Form.Field(Schema.String),
  choices: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
})(({ id, label, field, choices }) => (
  <div
    class="spar-field"
    role="radiogroup"
    aria-labelledby={`${id}-label`}
    aria-describedby={`${id}-problem`}
    aria-invalid={field.invalid}
  >
    <span id={`${id}-label`}>{label}</span>
    {choices.map((choice) => (
      <label key={choice.value} class="spar-check" for={`${id}-${choice.value}`}>
        <input
          id={`${id}-${choice.value}`}
          type="radio"
          name={field.name}
          value={choice.value}
          checked={Reactive.map(field.value, (picked) => picked === choice.value)}
          onChange={field.change(choice.value)}
          onBlur={field.touch}
        />
        {choice.label}
      </label>
    ))}
    <p id={`${id}-problem`} class="spar-problem" role="alert">
      {field.error}
    </p>
  </div>
))
