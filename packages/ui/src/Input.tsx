import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/Input.ts"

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
    use={Headless.input({ id, name, type, value, placeholder, disabled, invalid })}
    class="spar-input"
  />
))
