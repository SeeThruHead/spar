import { Effect, Option, Schema } from "effect"
import { Events, Form, Props, Reactive } from "spar"
import type { Action } from "spar"

type Bounds = { readonly min: number; readonly max: number; readonly step: number }

export const numberOf = (text: string): number | null => {
  if (text.trim() === "") return null

  const number = Number(text)

  return Number.isFinite(number) ? number : null
}

const decimalsOf = (number: number): number =>
  number
    .toFixed(10)
    .replace(/\.?0+$/, "")
    .replace(/^[^.]*\.?/, "").length

const within = (number: number, { min, max }: Bounds): number =>
  Math.min(Math.max(number, min), max)

export const steppedBy = (text: string, steps: number, bounds: Bounds): string => {
  const from = numberOf(text)
  if (from === null) return String(within(0, bounds))

  const decimals = Math.max(decimalsOf(from), decimalsOf(bounds.step))

  return String(within(Number((from + steps * bounds.step).toFixed(decimals)), bounds))
}

const steps: Readonly<Record<string, number>> = {
  ArrowUp: 1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
}

const ends = ({ min, max }: Bounds): Readonly<Record<string, number>> => ({ Home: min, End: max })

const stepping = (field: Form.Field<string>, by: number, bounds: Bounds) =>
  Effect.map(field.value.get, (text) => field.change(steppedBy(text, by, bounds)))

const keyed =
  (field: Form.Field<string>, bounds: Bounds) =>
  (event: KeyboardEvent): Action =>
    Option.match(Option.fromUndefinedOr(steps[event.key]), {
      onSome: (by) => [Events.cancel(event), stepping(field, by, bounds)],
      onNone: () =>
        Option.toArray(Option.fromUndefinedOr(ends(bounds)[event.key])).map((end) => [
          Events.cancel(event),
          field.change(String(end)),
        ]),
    })

export const NumberField = Props.view({
  id: Schema.String,
  label: Schema.String,
  min: Schema.Finite,
  max: Schema.Finite,
  step: Schema.Finite,
  field: Form.Field(Schema.String),
})(({ id, label, min, max, step, field }) => (
  <div class="spar-field">
    <label for={id}>{label}</label>
    <span class="spar-number">
      <button
        type="button"
        class="spar-button spar-quiet"
        aria-label={`Less ${label}`}
        tabIndex={-1}
        onClick={stepping(field, -1, { min, max, step })}
      >
        −
      </button>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        role="spinbutton"
        autocomplete="off"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Reactive.map(field.value, numberOf)}
        aria-describedby={`${id}-problem`}
        onKeydown={keyed(field, { min, max, step })}
        {...Form.text(field)}
      />
      <button
        type="button"
        class="spar-button spar-quiet"
        aria-label={`More ${label}`}
        tabIndex={-1}
        onClick={stepping(field, 1, { min, max, step })}
      >
        +
      </button>
    </span>
    <p id={`${id}-problem`} class="spar-problem" role="alert">
      {field.error}
    </p>
  </div>
))
