import { Form, Reactive } from "spar"
import type { Action, Element } from "spar"
import { Schema } from "effect"

export const Tone = Schema.Literals(["primary", "quiet", "danger"])

export type Tone = typeof Tone.Type

export const Button = ({
  label,
  tone,
  disabled,
  onPress,
}: {
  readonly label: string
  readonly tone: Tone
  readonly disabled: Reactive.Reactive<boolean>
  readonly onPress: Action
}) => (
  <button type="button" class={`spar-button spar-${tone}`} disabled={disabled} onClick={onPress}>
    {label}
  </button>
)

export const SubmitButton = ({
  label,
  busy,
}: {
  readonly label: string
  readonly busy: Reactive.Reactive<boolean>
}) => (
  <button type="submit" class="spar-button spar-primary" disabled={busy} aria-busy={busy}>
    {label}
  </button>
)

export const TextField = ({
  id,
  label,
  hint,
  type,
  field,
}: {
  readonly id: string
  readonly label: string
  readonly hint: string
  readonly type: "text" | "email" | "password" | "search" | "number" | "tel" | "url"
  readonly field: Form.Field<string>
}) => (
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

export const Checkbox = ({
  id,
  label,
  field,
}: {
  readonly id: string
  readonly label: string
  readonly field: Form.Field<boolean>
}) => (
  <div class="spar-field">
    <label class="spar-check" for={id}>
      <input id={id} type="checkbox" aria-describedby={`${id}-problem`} {...Form.checkbox(field)} />
      {label}
    </label>
    <p id={`${id}-problem`} class="spar-problem" role="alert">
      {field.error}
    </p>
  </div>
)

export const Switch = ({
  label,
  on,
  onToggle,
}: {
  readonly label: string
  readonly on: Reactive.Reactive<boolean>
  readonly onToggle: Action
}) => (
  <button type="button" role="switch" class="spar-switch" aria-checked={on} onClick={onToggle}>
    <span class="spar-switch-thumb" />
    {label}
  </button>
)
