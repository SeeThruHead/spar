import { Schema } from "effect"
import { Component, Form, Props } from "spar"

export const RadioView = Component.make(
  {
    id: Schema.String,
    name: Schema.String,
    value: Schema.String,
    label: Schema.String,
    checked: Props.Reactive(Schema.Boolean),
    onPick: Props.Action,
    onLeave: Props.Action,
  },
  function RadioView({ id, name, value, label, checked, onPick, onLeave }) {
    return (
      <label class="spar-check" for={id}>
        <input
          id={id}
          type="radio"
          name={name}
          value={value}
          checked={checked}
          onChange={onPick}
          onBlur={onLeave}
        />
        {label}
      </label>
    )
  },
)

export const RadioGroupView = Component.make(
  {
    id: Schema.String,
    label: Schema.String,
    field: Form.Field(Schema.String),
    radios: Schema.Array(Props.Element),
  },
  function RadioGroupView({ id, label, field, radios }) {
    return (
      <div
        class="spar-field"
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-problem`}
        aria-invalid={field.invalid}
      >
        <span id={`${id}-label`}>{label}</span>
        {radios}
        <p id={`${id}-problem`} class="spar-problem" role="alert">
          {field.error}
        </p>
      </div>
    )
  },
)
