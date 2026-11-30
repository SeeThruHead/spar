import { Effect, Option } from "effect"
import { Events, Form, Part, Reactive } from "spar"
import type { Action } from "spar"
import type { Bounds } from "./Slider.ts"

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

type Stepper = {
  readonly label: string
  readonly field: Form.Field<string>
  readonly bounds: Bounds
}

const stepper = (name: string, by: number, { field, bounds }: Stepper): Part.Part =>
  Part.make({
    type: "button",
    "aria-label": name,
    tabIndex: -1,
    onClick: stepping(field, by, bounds),
  })

export const less = (options: Stepper): Part.Part => stepper(`Less ${options.label}`, -1, options)

export const more = (options: Stepper): Part.Part => stepper(`More ${options.label}`, 1, options)

export const input = (id: string, field: Form.Field<string>, bounds: Bounds): Part.InputPart =>
  Part.forInput({
    ...Form.text(field),
    id,
    type: "text",
    inputMode: "decimal",
    role: "spinbutton",
    autocomplete: "off",
    "aria-valuemin": bounds.min,
    "aria-valuemax": bounds.max,
    "aria-valuenow": Reactive.map(field.value, numberOf),
    "aria-describedby": `${id}-problem`,
    onKeydown: keyed(field, bounds),
  })
