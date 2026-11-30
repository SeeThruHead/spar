import { Schema } from "effect"
import { Props } from "spar"

export const Fieldset = Props.view({
  legend: Schema.String,
  disabled: Schema.Boolean,
  children: Props.Element,
})(({ legend, disabled, children }) => (
  <fieldset class="spar-fieldset" disabled={disabled}>
    <legend>{legend}</legend>
    {children}
  </fieldset>
))
