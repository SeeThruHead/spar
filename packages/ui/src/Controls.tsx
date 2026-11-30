import { Form, Props } from "spar"
import { Schema } from "effect"
import * as Headless from "./headless/Controls.ts"
import * as Field from "./headless/Field.ts"

export const Tone = Schema.Literals(["primary", "quiet", "danger"])

export type Tone = typeof Tone.Type

export const Button = Props.view({
  label: Schema.String,
  tone: Tone,
  disabled: Schema.Boolean,
  onPress: Props.Action,
})(({ label, tone, disabled, onPress }) => (
  <button use={Headless.button({ disabled, onPress })} class={`spar-button spar-${tone}`}>
    {label}
  </button>
))

export const SubmitButton = Props.view({
  label: Schema.String,
  busy: Schema.Boolean,
})(({ label, busy }) => (
  <button use={Headless.submit({ busy })} class="spar-button spar-primary">
    {label}
  </button>
))

export const TextField = Props.view({
  id: Schema.String,
  label: Schema.String,
  hint: Schema.String,
  type: Schema.Literals(["text", "email", "password", "search", "number", "tel", "url"]),
  field: Form.Field(Schema.String),
})(({ id, label, hint, type, field }) => (
  <div class="spar-field">
    <label use={Field.label(id)}>{label}</label>
    <input use={Headless.text(id, type, field)} />
    <p use={Field.hint(id)} class="spar-hint">
      {hint}
    </p>
    <p use={Field.problem(id)} class="spar-problem">
      {field.error}
    </p>
  </div>
))

export const Select = Props.view({
  id: Schema.String,
  label: Schema.String,
  field: Form.Field(Schema.String),
  options: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
})(({ id, label, field, options }) => (
  <div class="spar-field">
    <label use={Field.label(id)}>{label}</label>
    <select use={Headless.select(id, field)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
    <p use={Field.problem(id)} class="spar-problem">
      {field.error}
    </p>
  </div>
))

export const Checkbox = Props.view({
  id: Schema.String,
  label: Schema.String,
  field: Form.Field(Schema.Boolean),
})(({ id, label, field }) => (
  <div class="spar-field">
    <label use={Field.label(id)} class="spar-check">
      <input use={Headless.checkbox(id, field)} />
      {label}
    </label>
    <p use={Field.problem(id)} class="spar-problem">
      {field.error}
    </p>
  </div>
))

export const Switch = Props.view({
  label: Schema.String,
  on: Schema.Boolean,
  onToggle: Props.Action,
})(({ label, on, onToggle }) => (
  <button use={Headless.toggle({ on, onToggle })} class="spar-switch">
    <span class="spar-switch-thumb" />
    {label}
  </button>
))
