import { DateTime, Effect, Option, Schema } from "effect"
import { Events, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"

const shown = { day: "2-digit", month: "2-digit", year: "numeric" } as const

const inLocale = (iso: string, locale: string): string =>
  DateTime.formatUtc(DateTime.makeUnsafe(`${iso}T00:00:00Z`), { ...shown, locale })

export const textOf = (iso: string, locale: string): string =>
  iso === "" ? "" : inLocale(iso, locale)

const sample = { year: "2033", month: "11", day: "22" }

const sampleText = (locale: string): string =>
  inLocale(`${sample.year}-${sample.month}-${sample.day}`, locale)

export const patternOf = (locale: string): string =>
  sampleText(locale)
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

export const parsed = (text: string, locale: string): Option.Option<string> => {
  const trimmed = text.trim()
  if (trimmed === "") return Option.some("")
  if (isIso.test(trimmed)) return real(trimmed)

  const parts = trimmed.split(/\D+/).filter((part) => part !== "")
  const order = orderOf(locale)
  if (parts.length !== order.length || /[a-z]/i.test(trimmed)) return Option.none()

  return real(
    [
      partAt(parts, order, "yyyy"),
      partAt(parts, order, "mm").padStart(2, "0"),
      partAt(parts, order, "dd").padStart(2, "0"),
    ].join("-"),
  )
}

export const make = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly name: string
  readonly locale: string
  readonly value: Held.Given<string> | null
}) {
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const draft = yield* UiState.make("draft", Schema.NullOr(Schema.String), null)
  const problem = yield* UiState.make("problem", Schema.String, "")
  const pattern = patternOf(options.locale)
  const text = yield* Held.drafted(
    draft,
    Reactive.map(held.value, (iso) => textOf(iso, options.locale)),
  )
  const commit = Effect.map(draft.get, (typed): Action => {
    if (typed === null) return []

    return Option.match(parsed(typed, options.locale), {
      onNone: () => UiState.set(problem, `Write the date as ${pattern}`),
      onSome: (iso) => [UiState.set(problem, ""), UiState.set(draft, null), held.ask(iso, "type")],
    })
  })

  return {
    value: held.value,
    pattern,
    problem: UiState.value(problem),
    label: Part.make({ for: options.id }),
    hint: Part.make({ id: `${options.id}-hint` }),
    alert: Part.make({ id: `${options.id}-problem`, role: "alert" }),
    field: Part.forInput({ type: "hidden", name: options.name, value: held.value }),
    input: Part.forInput({
      id: options.id,
      type: "text",
      inputMode: "numeric",
      autocomplete: "off",
      placeholder: pattern,
      "aria-invalid": Reactive.map(problem, (said) => said !== ""),
      "aria-describedby": `${options.id}-hint ${options.id}-problem`,
      value: text,
      onInput: (event) => UiState.set(draft, event.currentTarget.value),
      onBlur: commit,
      onKeydown: (event) => (event.key === "Enter" ? [Events.cancel(event), commit] : []),
    }),
  }
})
