import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/Progress.ts"

export const Progress = Props.view({
  label: Schema.String,
  value: Schema.NullOr(Schema.Finite),
  max: Schema.Finite,
})(({ label, value, max }) => (
  <div use={Headless.part({ label, value, max })} class="spar-progress">
    <div use={Headless.bar({ value, max })} class="spar-progress-bar" />
  </div>
))
