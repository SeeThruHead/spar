import { Effect, Schema } from "effect"
import { Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { decadeStart, decadeTitle } from "../periods.ts"
import { month, pagingOf } from "./month.ts"
import type { Bounds, Paging } from "./month.ts"
import * as MonthPicker from "./MonthPicker.ts"
import { among, ignored, one, toggled } from "./picked.ts"
import * as YearPicker from "./YearPicker.ts"

export type Level = "month" | "year" | "decade"

const Level = Schema.Literals(["month", "year", "decade"])

const above: Readonly<Record<Level, Level>> = { month: "year", year: "decade", decade: "decade" }

const ranks: Readonly<Record<Level, number>> = { month: 0, year: 1, decade: 2 }

type Levels = { readonly lowest: Level; readonly highest: Level }

const kept = (level: Level, { lowest, highest }: Levels): Level => {
  if (ranks[level] < ranks[lowest]) return lowest

  return ranks[level] > ranks[highest] ? highest : level
}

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
    readonly level?: Level
    readonly minLevel?: Level
    readonly maxLevel?: Level
  },
) {
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const bounds = options.bounds ?? {}
  const levels: Levels = {
    lowest: options.minLevel ?? "month",
    highest: options.maxLevel ?? "decade",
  }
  const days = yield* month({
    ...pagingOf(options),
    label: options.label,
    several: false,
    bounds,
    picked: Reactive.map(held.value, one),
    autoFocus: options.autoFocus,
    onPick: (day) => held.ask(day, "choose"),
    onSeen: ignored,
  })
  const level = yield* UiState.make("level", Level, kept(options.level ?? "month", levels))
  const down = (to: Level): Action => UiState.set(level, kept(to, levels))
  const inYear = (year: string, reason: Held.Reason): Action =>
    Effect.map(days.page.get, (now) => days.turn(`${year}${now.slice(4)}`, reason))
  const endsAt = (at: Level, day: string): Action =>
    levels.lowest === at ? held.ask(day, "choose") : []
  const years = Reactive.map(days.page, yearOf)
  const months = yield* MonthPicker.make({
    label: options.label,
    autoFocus: false,
    bounds,
    value: {
      value: Reactive.map(held.value, (day) => day.slice(0, 7)),
      onAsk: (picked) => [
        days.turn(picked, "choose"),
        down("month"),
        endsAt("year", `${picked}-01`),
      ],
    },
    page: { value: years, onAsk: (year) => inYear(year, "press") },
  })
  const decade = yield* YearPicker.make({
    label: options.label,
    autoFocus: false,
    bounds,
    value: {
      value: Reactive.map(held.value, yearOf),
      onAsk: (year) => [inYear(year, "choose"), down("year"), endsAt("decade", `${year}-01-01`)],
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
      disabled: Reactive.map(level, (now) => now === levels.highest),
      onClick: UiState.update(level, (now) => kept(above[now], levels)),
    }),
    months,
    years: decade,
  }
})

export const makeSeveral = Effect.fnUntraced(function* (
  options: Paging & {
    readonly label: string
    readonly autoFocus: boolean
    readonly value: Held.Given<ReadonlyArray<string>> | null
    readonly bounds?: Bounds
  },
) {
  const held = yield* Held.make("value", Schema.Array(Schema.String), [], options.value)
  const days = yield* month({
    ...pagingOf(options),
    label: options.label,
    several: true,
    bounds: options.bounds ?? {},
    picked: Reactive.map(held.value, among),
    autoFocus: options.autoFocus,
    onPick: (day) => Effect.map(held.get, (now) => held.ask(toggled(now, day), "choose")),
    onSeen: ignored,
  })

  return { ...days, value: held.value }
})
