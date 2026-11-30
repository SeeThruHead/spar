import { Schema } from "effect"
import { Props } from "spar"

export const Toggle = Props.view({
  label: Schema.String,
  pressed: Schema.Boolean,
  onToggle: Props.Action,
})(({ label, pressed, onToggle }) => (
  <button type="button" class="spar-toggle" aria-pressed={pressed} onClick={onToggle}>
    {label}
  </button>
))
