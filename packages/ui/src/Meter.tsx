import { Schema } from "effect"
import { Props } from "spar"
import { percentOf } from "./Progress.tsx"

const kept = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max))

export const Meter = Props.view({
  label: Schema.String,
  value: Schema.Finite,
  min: Schema.Finite,
  max: Schema.Finite,
  text: Schema.String,
})(({ label, value, min, max, text }) => (
  <div
    class="spar-meter"
    role="meter"
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={kept(value, min, max)}
    aria-valuetext={text}
  >
    <span class="spar-meter-head" aria-hidden="true">
      <span>{label}</span>
      <span>{text}</span>
    </span>
    <span class="spar-progress">
      <span
        class="spar-progress-bar"
        style={{ inlineSize: `${percentOf(kept(value, min, max) - min, max - min)}%` }}
      />
    </span>
  </div>
))
