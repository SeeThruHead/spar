import { Array, DateTime, Effect, Schema } from "effect"
import { Held, Part, Reactive } from "spar"
import { dayNumber, isAllowed, isoDay, plus, shortMonth } from "../days.ts"
import type { Bounds } from "../days.ts"

export type Labels = { readonly previous?: string; readonly next?: string }

const named = (label: string | undefined) => (label === undefined ? {} : { "aria-label": label })

const isBefore = (iso: string, { earliest }: Bounds): boolean =>
  earliest !== undefined && iso < earliest

const isAfter = (iso: string, { latest }: Bounds): boolean => latest !== undefined && iso > latest

export const make = Effect.fnUntraced(function* (options: {
  readonly value: Held.Given<string> | null
  readonly page?: Held.Given<string> | null
  readonly initialPage?: string
  readonly count?: number
  readonly bounds?: Bounds
  readonly locale?: string
  readonly labels?: Labels
}) {
  const count = options.count ?? 7
  const bounds = options.bounds ?? {}
  const locale = options.locale ?? "en-US"
  const labels = options.labels ?? {}
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const picked = yield* held.get
  const today = yield* Effect.map(DateTime.now, isoDay)
  const page = yield* Held.make(
    "page",
    Schema.String,
    options.initialPage ?? (picked === "" ? today : picked),
    options.page ?? null,
  )
  const shown = yield* Reactive.zip(page.value, held.value)
  const turned = (by: number) => Effect.map(page.get, (first) => page.ask(plus(first, by), "press"))
  const days = Array.range(0, count - 1).map((index) => {
    const date = Reactive.map(page.value, (first) => plus(first, index))

    return {
      index,
      date,
      month: Reactive.map(date, (iso) => shortMonth(iso, locale)),
      day: Reactive.map(date, dayNumber),
      part: Part.make({
        type: "button",
        "aria-label": date,
        "aria-pressed": Reactive.map(shown, ([first, chosen]) => plus(first, index) === chosen),
        disabled: Reactive.map(date, (iso) => !isAllowed(iso, bounds)),
        onClick: Effect.map(date.get, (iso) => held.ask(iso, "choose")),
      }),
    }
  })

  return {
    value: held.value,
    page: page.value,
    days,
    previous: Part.make({
      type: "button",
      ...named(labels.previous),
      disabled: Reactive.map(page.value, (first) => isBefore(plus(first, -1), bounds)),
      onClick: turned(-count),
    }),
    next: Part.make({
      type: "button",
      ...named(labels.next),
      disabled: Reactive.map(page.value, (first) => isAfter(plus(first, count), bounds)),
      onClick: turned(count),
    }),
  }
})
