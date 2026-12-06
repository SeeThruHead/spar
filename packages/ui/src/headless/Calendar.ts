import { Effect, Schema } from "effect"
import { Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { decadeStart, decadeTitle } from "../periods.ts"
import { month, pagingOf } from "./month.ts"
import type { Bounds, Paging } from "./month.ts"
import * as MonthPicker from "./MonthPicker.ts"
import * as YearPicker from "./YearPicker.ts"

export type Level = "month" | "year" | "decade"

const Level = Schema.Literals(["month", "year", "decade"])

const above: Readonly<Record<Level, Level>> = { month: "year", year: "decade", decade: "decade" }

const yearOf = (page: string): string => page.slice(0, 4)

const titleAt = (level: Level, page: string, monthly: string): string => {
  if (level === "decade") return decadeTitle(yearOf(page))

  return level === "year" ? yearOf(page) : monthly
}

export const make = Effect.fnUntraced(function* (
  options: Paging & {
    readonly label: string
    readonly autoFocus: boolean
    readonly value: Held.Given<string> | null
    readonly bounds?: Bounds
  },
) {
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const bounds = options.bounds ?? {}
  const days = yield* month({
    ...pagingOf(options),
    label: options.label,
    several: false,
    bounds,
    range: Reactive.map(held.value, (day) => ({ from: day, to: day })),
    autoFocus: options.autoFocus,
    onPick: (day) => held.ask(day, "choose"),
    onSeen: () => [],
  })
  const level = yield* UiState.make("level", Level, "month")
  const inYear = (year: string, reason: Held.Reason): Action =>
    Effect.map(days.page.get, (now) => days.turn(`${year}${now.slice(4)}`, reason))
  const years = Reactive.map(days.page, yearOf)
  const months = yield* MonthPicker.make({
    label: options.label,
    autoFocus: false,
    bounds,
    value: {
      value: days.page,
      onAsk: (picked) => [days.turn(picked, "choose"), UiState.set(level, "month")],
    },
    page: { value: years, onAsk: (year) => inYear(year, "press") },
  })
  const decade = yield* YearPicker.make({
    label: options.label,
    autoFocus: false,
    bounds,
    value: {
      value: years,
      onAsk: (year) => [inYear(year, "choose"), UiState.set(level, "year")],
    },
    page: {
      value: Reactive.map(years, decadeStart),
      onAsk: (first) => inYear(first, "press"),
    },
  })
  const shown = yield* Reactive.zip(level, days.page)
  const titled = yield* Reactive.zip(shown, days.title)

  return {
    ...days,
    value: held.value,
    level: UiState.value(level),
    levelTitle: Reactive.map(titled, ([[now, at], monthly]) => titleAt(now, at, monthly)),
    climb: Part.make({
      type: "button",
      disabled: Reactive.map(level, (now) => now === "decade"),
      onClick: UiState.update(level, (now) => above[now]),
    }),
    months,
    years: decade,
  }
})
