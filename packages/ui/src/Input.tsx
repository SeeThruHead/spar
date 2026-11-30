import { Schema } from "effect"
import { Props, UiState } from "spar"
import { describedBy } from "./Field.tsx"

export const Input = Props.view({
  id: Schema.String,
  name: Schema.String,
  type: Schema.Literals(["text", "email", "password", "search", "number", "tel", "url"]),
  value: Props.State(Schema.String),
  placeholder: Schema.String,
  disabled: Schema.Boolean,
  invalid: Schema.Boolean,
})(({ id, name, type, value, placeholder, disabled, invalid }) => (
  <input
    id={id}
    name={name}
    class="spar-input"
    type={type}
    placeholder={placeholder}
    disabled={disabled}
    aria-invalid={invalid}
    aria-describedby={describedBy(id)}
    value={value}
    onInput={(event) => UiState.set(value, event.currentTarget.value)}
  />
))
