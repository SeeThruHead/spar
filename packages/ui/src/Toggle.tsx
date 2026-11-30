import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/Toggle.ts"

export const Toggle = Props.view({
  label: Schema.String,
  pressed: Schema.Boolean,
  onToggle: Props.Action,
})(({ label, pressed, onToggle }) => (
  <button use={Headless.part({ pressed, onToggle })} class="spar-toggle">
    {label}
  </button>
))
