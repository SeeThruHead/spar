import { Schema } from "effect"
import { Props } from "spar"

export const percentOf = (value: number, max: number): number =>
  max <= 0 ? 0 : Math.min(Math.max((value / max) * 100, 0), 100)

const widthOf = (value: number | null, max: number): string | null =>
  value === null ? null : `${percentOf(value, max)}%`

const reached = (value: number | null, max: number): number | null =>
  value === null ? null : Math.min(Math.max(value, 0), max)

export const Progress = Props.view({
  label: Schema.String,
  value: Schema.NullOr(Schema.Finite),
  max: Schema.Finite,
})(({ label, value, max }) => (
  <div
    class="spar-progress"
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={max}
    aria-valuenow={reached(value, max)}
    data-state={value === null ? "waiting" : "known"}
  >
    <div class="spar-progress-bar" style={{ inlineSize: widthOf(value, max) }} />
  </div>
))
