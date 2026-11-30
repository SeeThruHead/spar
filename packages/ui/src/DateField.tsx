import { DateTime, Effect, Option, Schema } from "effect"
import { Events, Props, UiState, View } from "spar"
import type { Action, Reactive } from "spar"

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

export const DateField = Effect.fn("DateField")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly name: string
    readonly locale: string
    readonly value: Reactive.Reactive<string>
    readonly onChange: (iso: string) => Action
  }) {
    const draft = yield* UiState.make("draft", Schema.NullOr(Schema.String), null)
    const problem = yield* UiState.make("problem", Schema.String, "")
    const pattern = patternOf(props.locale)
    const commit = Effect.map(draft.get, (text): Action => {
      if (text === null) return []

      return Option.match(parsed(text, props.locale), {
        onNone: () => UiState.set(problem, `Write the date as ${pattern}`),
        onSome: (iso) => [UiState.set(problem, ""), UiState.set(draft, null), props.onChange(iso)],
      })
    })

    return {
      ...props,
      pattern,
      value: UiState.value(props.value),
      draft: UiState.value(draft),
      problem: UiState.value(problem),
      onType: (event: { readonly currentTarget: { readonly value: string } }) =>
        UiState.set(draft, event.currentTarget.value),
      onCommit: commit,
      onKey: (event: KeyboardEvent): Action =>
        event.key === "Enter" ? [Events.cancel(event), commit] : [],
    }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-field">
        <label for={props.id}>{props.label}</label>
        <input
          id={props.id}
          type="text"
          inputMode="numeric"
          autocomplete="off"
          placeholder={props.pattern}
          aria-invalid={props.problem !== ""}
          aria-describedby={`${props.id}-hint ${props.id}-problem`}
          value={props.draft ?? textOf(props.value, props.locale)}
          onInput={props.onType}
          onBlur={props.onCommit}
          onKeydown={props.onKey}
        />
        <input type="hidden" name={props.name} value={props.value} />
        <p id={`${props.id}-hint`} class="spar-hint">
          {props.pattern}
        </p>
        <p id={`${props.id}-problem`} class="spar-problem" role="alert">
          {props.problem}
        </p>
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    name: Schema.String,
    locale: Schema.String,
    value: Props.Reactive(Schema.String),
    onChange: Props.Callback(Schema.String),
  }),
)
