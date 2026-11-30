import { Schema } from "effect"
import { Component, Form, Props } from "spar"

export const Tone = Schema.Literals(["primary", "quiet", "danger"])

export type Tone = typeof Tone.Type

export const Button = Component.make(
  {
    label: Schema.String,
    tone: Tone,
    disabled: Props.Reactive(Schema.Boolean),
    onPress: Props.Action,
  },
  function Button({ label, tone, disabled, onPress }) {
    return (
      <button
        type="button"
        class={`spar-button spar-${tone}`}
        disabled={disabled}
        onClick={onPress}
      >
        {label}
      </button>
    )
  },
)

export const SubmitButton = Component.make(
  { label: Schema.String, busy: Props.Reactive(Schema.Boolean) },
  function SubmitButton({ label, busy }) {
    return (
      <button type="submit" class="spar-button spar-primary" disabled={busy} aria-busy={busy}>
        {label}
      </button>
    )
  },
)

export const TextField = Component.make(
  {
    id: Schema.String,
    label: Schema.String,
    hint: Schema.String,
    type: Schema.Literals(["text", "email", "password", "search", "number", "tel", "url"]),
    field: Form.Field(Schema.String),
  },
  function TextField({ id, label, hint, type, field }) {
    return (
      <div class="spar-field">
        <label for={id}>{label}</label>
        <input
          id={id}
          type={type}
          aria-describedby={`${id}-hint ${id}-problem`}
          {...Form.text(field)}
        />
        <p id={`${id}-hint`} class="spar-hint">
          {hint}
        </p>
        <p id={`${id}-problem`} class="spar-problem" role="alert">
          {field.error}
        </p>
      </div>
    )
  },
)

export const OptionView = Component.make(
  { value: Schema.String, label: Schema.String },
  function OptionView({ value, label }) {
    return <option value={value}>{label}</option>
  },
)

export const SelectView = Component.make(
  {
    id: Schema.String,
    label: Schema.String,
    field: Form.Field(Schema.String),
    options: Schema.Array(Props.Element),
  },
  function SelectView({ id, label, field, options }) {
    return (
      <div class="spar-field">
        <label for={id}>{label}</label>
        <select id={id} aria-describedby={`${id}-problem`} {...Form.text(field)}>
          {options}
        </select>
        <p id={`${id}-problem`} class="spar-problem" role="alert">
          {field.error}
        </p>
      </div>
    )
  },
)

export const Checkbox = Component.make(
  { id: Schema.String, label: Schema.String, field: Form.Field(Schema.Boolean) },
  function Checkbox({ id, label, field }) {
    return (
      <div class="spar-field">
        <label class="spar-check" for={id}>
          <input
            id={id}
            type="checkbox"
            aria-describedby={`${id}-problem`}
            {...Form.checkbox(field)}
          />
          {label}
        </label>
        <p id={`${id}-problem`} class="spar-problem" role="alert">
          {field.error}
        </p>
      </div>
    )
  },
)

export const Switch = Component.make(
  { label: Schema.String, on: Props.Reactive(Schema.Boolean), onToggle: Props.Action },
  function Switch({ label, on, onToggle }) {
    return (
      <button type="button" role="switch" class="spar-switch" aria-checked={on} onClick={onToggle}>
        <span class="spar-switch-thumb" />
        {label}
      </button>
    )
  },
)
