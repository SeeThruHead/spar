import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/Meter.ts"

export const Meter = Props.view({
  label: Schema.String,
  value: Schema.Finite,
  min: Schema.Finite,
  max: Schema.Finite,
  text: Schema.String,
})(({ label, value, min, max, text }) => (
  <div use={Headless.part({ label, value, min, max, text })} class="spar-meter">
    <span class="spar-meter-head" aria-hidden="true">
      <span>{label}</span>
      <span>{text}</span>
    </span>
    <span class="spar-progress">
      <span use={Headless.bar({ value, min, max })} class="spar-progress-bar" />
    </span>
  </div>
))
