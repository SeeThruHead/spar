import { Array, DateTime, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { isAllowed } from "../days.ts"
import type { Bounds } from "../days.ts"
import { opened } from "./disclosure.ts"
import { Opened } from "./picker.ts"

export { popup } from "./picker.ts"

export const Dropdown = Schema.Struct({
  ...Opened.fields,
  day: Held.Given(Schema.String),
})

export type Dropdown = typeof Dropdown.Type

const dayOf = (iso: string): DateTime.Utc => DateTime.makeUnsafe(`${iso}T00:00:00Z`)

const shown = { day: "2-digit", month: "2-digit", year: "numeric" } as const

const inLocale = (iso: string, locale: string): string =>
  DateTime.formatUtc(dayOf(iso), { ...shown, locale })

export const textOf = (iso: string, locale: string): string =>
  iso === "" ? "" : inLocale(iso, locale)

const sample = { year: "2033", month: "11", day: "22" }

const sampleDay = `${sample.year}-${sample.month}-${sample.day}`

export const patternOf = (locale: string): string =>
  inLocale(sampleDay, locale)
    .replace(sample.year, "yyyy")
    .replace(sample.month, "mm")
    .replace(sample.day, "dd")

const orderOf = (locale: string): ReadonlyArray<string> =>
  [...patternOf(locale).matchAll(/yyyy|mm|dd/g)].map(([part]) => part)

const partAt = (parts: ReadonlyArray<string>, order: ReadonlyArray<string>, name: string): string =>
  String(parts[order.indexOf(name)])

const isIso = /^\d{4}-\d{2}-\d{2}$/

const real = (iso: string): Option.Option<string> =>
  Option.flatMap(
    Option.liftPredicate(iso, (text) => isIso.test(text)),
    (text) =>
      Option.filter(
        Option.map(DateTime.make(`${text}T00:00:00Z`), DateTime.formatIsoDateUtc),
        (day) => day === text,
      ),
  )

const isoOf = (year: string, month: string, day: string): Option.Option<string> =>
  real([year, month.padStart(2, "0"), day.padStart(2, "0")].join("-"))

export const parsed = (text: string, locale: string): Option.Option<string> => {
  const trimmed = text.trim()
  if (trimmed === "") return Option.some("")
  if (isIso.test(trimmed)) return real(trimmed)

  const parts = trimmed.split(/\D+/).filter((part) => part !== "")
  const order = orderOf(locale)
  if (parts.length !== order.length || /[a-z]/i.test(trimmed)) return Option.none()

  return isoOf(partAt(parts, order, "yyyy"), partAt(parts, order, "mm"), partAt(parts, order, "dd"))
}

export type Format = {
  readonly show: (iso: string, locale: string) => string
  readonly parse: (text: string, locale: string) => Option.Option<string>
  readonly pattern: (locale: string) => string
  readonly inputMode: "numeric" | "text"
}

export const numeric: Format = {
  show: textOf,
  parse: parsed,
  pattern: patternOf,
  inputMode: "numeric",
}

const longText = (iso: string, locale: string): string =>
  DateTime.formatUtc(dayOf(iso), { locale, day: "numeric", month: "long", year: "numeric" })

const monthNames = (locale: string): ReadonlyArray<string> =>
  Array.makeBy(12, (index) =>
    DateTime.formatUtc(dayOf(`2033-${String(index + 1).padStart(2, "0")}-01`), {
      locale,
      month: "long",
    }).toLowerCase(),
  )

const monthIn = (words: ReadonlyArray<string>, locale: string): Option.Option<number> =>
  Array.findFirstIndex(monthNames(locale), (name) =>
    words.some((word) => word.length >= 3 && name.startsWith(word)),
  )

const wordsOf = (text: string): ReadonlyArray<string> =>
  text
    .toLowerCase()
    .split(/[\s,./-]+/)
    .filter((word) => word !== "")

const longParsed = (text: string, locale: string): Option.Option<string> => {
  const words = wordsOf(text)
  if (words.length === 0) return Option.some("")

  const numbers = words.filter((word) => /^\d+$/.test(word))
  const year = numbers.find((word) => word.length === 4)
  const day = numbers.find((word) => word.length <= 2)
  if (year === undefined || day === undefined || words.length !== 3) return Option.none()

  return Option.flatMap(monthIn(words, locale), (month) => isoOf(year, String(month + 1), day))
}

export const long: Format = {
  show: (iso, locale) => (iso === "" ? "" : longText(iso, locale)),
  parse: longParsed,
  pattern: (locale) => longText(sampleDay, locale),
  inputMode: "text",
}

const between = ({ earliest, latest }: Bounds): string =>
  `Pick a day from ${earliest ?? "any day"} to ${latest ?? "any day"}`

export type Options = {
  readonly id: string
  readonly name: string
  readonly locale: string
  readonly value: Held.Given<string> | null
  readonly format?: Format
  readonly reportAs?: "done" | "typed"
  readonly onInvalid?: "keep" | "clear"
  readonly bounds?: Bounds
  readonly placeholder?: string
  readonly clearLabel?: string
  readonly dropdown?: { readonly label: string; readonly open: Held.Given<boolean> | null }
}

type Read = { readonly iso: string } | { readonly problem: string }

const readOf = (typed: string, options: Options, format: Format, bounds: Bounds): Read =>
  Option.match(format.parse(typed, options.locale), {
    onNone: () => ({ problem: `Write the date as ${format.pattern(options.locale)}` }),
    onSome: (iso) =>
      iso === "" || isAllowed(iso, bounds) ? { iso } : { problem: between(bounds) },
  })

export const make = Effect.fnUntraced(function* (options: Options) {
  const format = options.format ?? numeric
  const typedMode = options.reportAs === "typed"
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const draft = yield* UiState.make("draft", Schema.NullOr(Schema.String), null)
  const problem = yield* UiState.make("problem", Schema.String, "")
  const returning = yield* UiState.make("returning", Schema.Boolean, false)
  const pattern = format.pattern(options.locale)
  const disclosure = yield* opened({ open: options.dropdown?.open ?? null })
  const anchor = disclosure.anchor
  const text = yield* Held.drafted(
    draft,
    Reactive.map(held.value, (iso) => format.show(iso, options.locale)),
  )
  const bounds = options.bounds ?? {}
  const reading = (typed: string): Read => readOf(typed, options, format, bounds)
  const settled: Action = [UiState.set(problem, ""), UiState.set(draft, null)]
  const refused = (said: string): Action =>
    options.onInvalid === "clear" ? settled : UiState.set(problem, said)
  const commit = Effect.map(draft.get, (typed): Action => {
    if (typed === null) return []

    const read = reading(typed)
    if ("problem" in read) return refused(read.problem)
    if (typedMode) return settled

    return [settled, held.ask(read.iso, "type")]
  })
  const typing = (typed: string): Action => {
    const read = reading(typed)
    const asked = typedMode && "iso" in read ? [held.ask(read.iso, "type")] : []

    return [UiState.set(draft, typed), ...asked]
  }
  const focusBack: Action = [UiState.set(returning, true), Handle.focus(anchor)]
  const onClose = (reason: Held.Reason): Action => [
    disclosure.held.ask(false, reason),
    Effect.map(disclosure.held.get, (open) => (open ? [] : focusBack)),
  ]
  const onFocus = Effect.map(returning.get, (back): Action => {
    if (back) return UiState.set(returning, false)
    if (options.dropdown === undefined) return []

    return disclosure.held.ask(true, "focus")
  })
  const onKey = (event: KeyboardEvent): Action => {
    if (event.key === "Enter") return [Events.cancel(event), commit]
    if (event.key === "Escape" && options.dropdown !== undefined) {
      return disclosure.held.ask(false, "escape")
    }

    return []
  }
  const popupParts =
    options.dropdown === undefined
      ? {}
      : {
          "aria-haspopup": "dialog" as const,
          "aria-expanded": disclosure.held.value,
          "data-state": disclosure.state,
        }

  return {
    value: held.value,
    pattern,
    problem: UiState.value(problem),
    open: disclosure.held.value,
    label: Part.make({ for: options.id }),
    hint: Part.make({ id: `${options.id}-hint` }),
    alert: Part.make({ id: `${options.id}-problem`, role: "alert" }),
    field: Part.forInput({ type: "hidden", name: options.name, value: held.value }),
    input: Part.forInput({
      ref: anchor,
      id: options.id,
      type: "text",
      inputMode: format.inputMode,
      autocomplete: "off",
      placeholder: options.placeholder ?? pattern,
      "aria-invalid": Reactive.map(problem, (said) => said !== ""),
      "aria-describedby": `${options.id}-hint ${options.id}-problem`,
      ...popupParts,
      value: text,
      onInput: (event) => typing(event.currentTarget.value),
      onFocus,
      onBlur: commit,
      onKeydown: onKey,
    }),
    clear: Part.make({
      type: "button",
      "aria-label": options.clearLabel ?? "Clear date",
      tabIndex: -1,
      hidden: Reactive.map(text, (now) => now === ""),
      onClick: [settled, held.ask("", "press"), focusBack],
    }),
    dropdown: {
      label: options.dropdown?.label ?? "",
      anchor,
      onClose,
      day: {
        value: held.value,
        onAsk: (next: string, reason: Held.Reason): Action => [
          settled,
          held.ask(next, reason),
          onClose("choose"),
        ],
      },
    },
  }
})
