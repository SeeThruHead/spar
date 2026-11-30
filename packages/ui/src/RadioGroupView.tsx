import { Form, Reactive } from "spar"
import type { Action, Element } from "spar"

export const RadioView = ({
  id,
  name,
  value,
  label,
  checked,
  onPick,
  onLeave,
}: {
  readonly id: string
  readonly name: string
  readonly value: string
  readonly label: string
  readonly checked: Reactive.Reactive<boolean>
  readonly onPick: Action
  readonly onLeave: Action
}) => (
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

export const RadioGroupView = ({
  id,
  label,
  field,
  radios,
}: {
  readonly id: string
  readonly label: string
  readonly field: Form.Field<string>
  readonly radios: ReadonlyArray<Element>
}) => (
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
