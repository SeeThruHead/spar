import { Form, Props } from "spar"
import type { Element } from "spar"
import { Schema } from "effect"

export const Tone = Schema.Literals(["primary", "quiet", "danger"])

export type Tone = typeof Tone.Type

export const Button = Props.view({
  label: Schema.String,
  tone: Tone,
  disabled: Props.Reactive(Schema.Boolean),
  onPress: Props.Action,
})(({ label, tone, disabled, onPress }) => (
  <button type="button" class={`spar-button spar-${tone}`} disabled={disabled} onClick={onPress}>
    {label}
  </button>
))

export const SubmitButton = Props.view({
  label: Schema.String,
  busy: Props.Reactive(Schema.Boolean),
})(({ label, busy }) => (
  <button type="submit" class="spar-button spar-primary" disabled={busy} aria-busy={busy}>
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
))

export const OptionView = ({
  value,
  label,
}: {
  readonly value: string
  readonly label: string
}) => <option value={value}>{label}</option>

export const SelectView = ({
  id,
  label,
  field,
  options,
}: {
  readonly id: string
  readonly label: string
  readonly field: Form.Field<string>
  readonly options: ReadonlyArray<Element>
}) => (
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

export const Checkbox = Props.view({
  id: Schema.String,
  label: Schema.String,
  field: Form.Field(Schema.Boolean),
})(({ id, label, field }) => (
  <div class="spar-field">
    <label class="spar-check" for={id}>
      <input id={id} type="checkbox" aria-describedby={`${id}-problem`} {...Form.checkbox(field)} />
      {label}
    </label>
    <p id={`${id}-problem`} class="spar-problem" role="alert">
      {field.error}
    </p>
  </div>
))

export const Switch = Props.view({
  label: Schema.String,
  on: Props.Reactive(Schema.Boolean),
  onToggle: Props.Action,
})(({ label, on, onToggle }) => (
  <button type="button" role="switch" class="spar-switch" aria-checked={on} onClick={onToggle}>
    <span class="spar-switch-thumb" />
    {label}
  </button>
))
