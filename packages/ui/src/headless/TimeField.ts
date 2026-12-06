import { Array, Effect, Option, Predicate, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import {
  choicesOf,
  clampedTime,
  Kind,
  kindsOf,
  padded,
  Parts,
  partsOf,
  rangeOf,
  stepped,
  typedDigit,
  valueOf,
} from "../timing.ts"
import type { Format, Numeric, Period, Range, Shape } from "../timing.ts"

export type { Format, Kind, Period } from "../timing.ts"

export type Steps = {
  readonly hours?: number
  readonly minutes?: number
  readonly seconds?: number
}

export type Labels = Partial<Record<Kind | "clear", string>>

type Choice = number | Period

type Typing = { readonly kind: Kind; readonly digit: number } | null

const Typing = Schema.NullOr(Schema.Struct({ kind: Kind, digit: Schema.Int }))

const named: Readonly<Record<Kind | "clear", string>> = {
  hours: "Hours",
  minutes: "Minutes",
  seconds: "Seconds",
  period: "AM/PM",
  clear: "Clear time",
}

const empty = "--"
const periods: Readonly<Record<string, Period>> = { a: "AM", A: "AM", p: "PM", P: "PM" }

const arrows: Readonly<Record<string, number>> = { ArrowUp: 1, ArrowDown: -1 }

const erasing: ReadonlySet<string> = new Set(["Backspace", "Delete"])

const digitOf = (key: string): number | null => (/^\d$/.test(key) ? Number(key) : null)

const flipped = (now: Period | null): Period => (now === "AM" ? "PM" : "AM")

const periodRange: Range = { low: 0, high: 1 }

const periodNumber = (period: Period | null): number | null => {
  if (period === null) return null

  return period === "AM" ? 0 : 1
}

const numberIn = (parts: Parts, kind: Kind): number | null =>
  kind === "period" ? periodNumber(parts.period) : parts[kind]

const textOf = (choice: Choice | null): string => {
  if (choice === null) return empty

  return Predicate.isString(choice) ? choice : padded(choice)
}

const typedIn = (typing: Typing, kind: Kind): number | null =>
  typing?.kind === kind ? typing.digit : null

const shownText = (parts: Parts, typing: Typing, kind: Kind): string => {
  const digit = typedIn(typing, kind)

  return digit === null ? textOf(parts[kind]) : padded(digit)
}

const withKind = (parts: Parts, kind: Kind, choice: Choice | null): Parts => {
  if (Predicate.isString(choice)) return { ...parts, period: choice }
  if (kind === "period") return { ...parts, period: null }
  if (kind === "hours") return { ...parts, hours: choice }
  if (kind === "minutes") return { ...parts, minutes: choice }

  return { ...parts, seconds: choice }
}

const periodFor = (key: string, now: Period | null): Period | null | undefined => {
  if (erasing.has(key)) return null
  if (arrows[key] !== undefined) return flipped(now)

  return periods[key]
}

export const make = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly label: string
  readonly value: Held.Given<string> | null
  readonly format?: Format
  readonly withSeconds?: boolean
  readonly min?: string
  readonly max?: string
  readonly steps?: Steps
  readonly labels?: Labels
  readonly disabled?: boolean
  readonly readOnly?: boolean
}) {
  const shape: Shape = {
    format: options.format ?? "24h",
    withSeconds: options.withSeconds ?? false,
  }
  const bounds = {
    ...(options.min === undefined ? {} : { min: options.min }),
    ...(options.max === undefined ? {} : { max: options.max }),
  }
  const kinds = kindsOf(shape)
  const held = yield* Held.make("time", Schema.String, "", options.value)
  const draft = yield* UiState.make("draft", Schema.NullOr(Parts), null)
  const typing = yield* UiState.make("typing", Typing, null)
  const drafted = yield* Reactive.zip(draft, held.value)
  const shown = Reactive.map(drafted, ([parts, value]) =>
    parts !== null && value === "" ? parts : partsOf(value, shape.format),
  )
  const state = yield* Reactive.zip(shown, typing)
  const handles = yield* Effect.forEach(kinds, () => Handle.make)
  const labelOf = (kind: Kind | "clear"): string => options.labels?.[kind] ?? named[kind]
  const disabled = options.disabled === true
  const locked = disabled || options.readOnly === true
  const unlocked = (action: Action): Action => (locked ? [] : action)
  const rangeFor = (kind: Kind): Range =>
    kind === "period" ? periodRange : rangeOf(kind, shape.format)
  const stepOf = (kind: Numeric): number => options.steps?.[kind] ?? 1
  const put = (next: Parts, reason: Held.Reason): Action => {
    const value = valueOf(next, shape)

    return value === ""
      ? [UiState.set(draft, next), held.ask("", reason)]
      : [UiState.set(draft, null), held.ask(value, reason)]
  }
  const after = (kind: Kind): Action =>
    Option.toArray(Array.get(handles, kinds.indexOf(kind) + 1)).map(Handle.focus)
  const digitTyped = (kind: Numeric, digit: number, parts: Parts, now: Typing): Action => {
    const typed = typedDigit(typedIn(now, kind), digit, rangeOf(kind, shape.format))

    return [
      UiState.set(typing, typed.digit === null ? null : { kind, digit: typed.digit }),
      put(withKind(parts, kind, typed.value), "type"),
      typed.digit === null ? after(kind) : [],
    ]
  }
  const numberKey = (
    kind: Numeric,
    key: string,
    parts: Parts,
    now: Typing,
  ): Option.Option<Action> => {
    const digit = digitOf(key)
    if (digit !== null) return Option.some(digitTyped(kind, digit, parts, now))

    const by = arrows[key]
    if (by !== undefined) {
      const next = stepped(parts[kind], by * stepOf(kind), rangeOf(kind, shape.format))

      return Option.some(put(withKind(parts, kind, next), "key"))
    }

    return erasing.has(key) ? Option.some(put(withKind(parts, kind, null), "key")) : Option.none()
  }
  const periodKey = (key: string, parts: Parts): Option.Option<Action> =>
    Option.map(Option.fromUndefinedOr(periodFor(key, parts.period)), (period) =>
      put(withKind(parts, "period", period), "key"),
    )
  const keyed =
    (kind: Kind) =>
    (event: KeyboardEvent): Action =>
      unlocked(
        Effect.map(state.get, ([parts, now]) =>
          Option.match(
            kind === "period"
              ? periodKey(event.key, parts)
              : numberKey(kind, event.key, parts, now),
            {
              onNone: () => [],
              onSome: (action) => [Events.cancel(event), action],
            },
          ),
        ),
      )
  const settled: Action = [
    UiState.set(typing, null),
    Effect.map(held.get, (value) => {
      const kept = clampedTime(value, bounds)

      return kept === value ? [] : held.ask(kept, "focus")
    }),
  ]
  const choicesFor = (kind: Kind): ReadonlyArray<Choice> =>
    kind === "period" ? ["AM", "PM"] : choicesOf(rangeOf(kind, shape.format), stepOf(kind))

  return {
    value: held.value,
    group: Part.make({ id: options.id, role: "group", "aria-label": options.label }),
    fields: Array.zip(kinds, handles).map(([kind, handle]) => {
      const text = Reactive.map(state, ([parts, now]) => shownText(parts, now, kind))
      const range = rangeFor(kind)

      return {
        kind,
        text,
        part: Part.make({
          ref: handle,
          role: "spinbutton",
          tabIndex: disabled ? -1 : 0,
          "aria-disabled": disabled ? true : null,
          "aria-readonly": options.readOnly === true ? true : null,
          "aria-label": labelOf(kind),
          "aria-valuemin": range.low,
          "aria-valuemax": range.high,
          "aria-valuenow": Reactive.map(shown, (parts) => numberIn(parts, kind)),
          "aria-valuetext": text,
          onKeydown: keyed(kind),
          onBlur: unlocked(settled),
        }),
      }
    }),
    lists: kinds.map((kind) => ({
      kind,
      part: Part.make({ role: "listbox", "aria-label": labelOf(kind) }),
      options: choicesFor(kind).map((choice) => ({
        choice,
        text: textOf(choice),
        part: Part.make({
          role: "option",
          "aria-selected": Reactive.map(shown, (parts) => parts[kind] === choice),
          "aria-disabled": locked ? true : null,
          onClick: unlocked(
            Effect.map(shown.get, (parts) => put(withKind(parts, kind, choice), "choose")),
          ),
        }),
      })),
    })),
    clear: Part.make({
      type: "button",
      "aria-label": labelOf("clear"),
      disabled: locked,
      onClick: unlocked([
        UiState.set(draft, null),
        UiState.set(typing, null),
        held.ask("", "press"),
      ]),
    }),
  }
})
