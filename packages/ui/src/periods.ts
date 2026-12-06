import { Array, DateTime, Option } from "effect"
import type { Bounds } from "./days.ts"

export type Period = { readonly value: string; readonly text: string; readonly title: string }

const monthStart = (month: string): DateTime.Utc => DateTime.makeUnsafe(`${month}-01T00:00:00Z`)

const monthName = (month: string, form: "short" | "long"): string =>
  DateTime.formatUtc(monthStart(month), { locale: "en-US", month: form })

export const monthsIn = (year: string): ReadonlyArray<Period> =>
  Array.makeBy(12, (index) => {
    const value = `${year}-${String(index + 1).padStart(2, "0")}`

    return { value, text: monthName(value, "short"), title: `${monthName(value, "long")} ${year}` }
  })

export const decadeStart = (year: string): string => String(Math.floor(Number(year) / 10) * 10)

export const yearsIn = (decade: string): ReadonlyArray<Period> =>
  Array.makeBy(10, (index) => {
    const value = String(Number(decadeStart(decade)) + index)

    return { value, text: value, title: value }
  })

export const decadeTitle = (decade: string): string => {
  const first = Number(decadeStart(decade))

  return `${first} – ${first + 9}`
}

export const shiftedYear = (year: string, by: number): string => String(Number(year) + by)

const isAfter = (value: string, latest: string | undefined): boolean =>
  latest !== undefined && value > latest.slice(0, value.length)

const isBefore = (value: string, earliest: string | undefined): boolean =>
  earliest !== undefined && value < earliest.slice(0, value.length)

export const isWithinBounds = (value: string, { earliest, latest }: Bounds): boolean =>
  !isBefore(value, earliest) && !isAfter(value, latest)

const moves: Readonly<Record<string, (index: number, count: number, columns: number) => number>> = {
  ArrowLeft: (index) => index - 1,
  ArrowRight: (index) => index + 1,
  ArrowUp: (index, _, columns) => index - columns,
  ArrowDown: (index, _, columns) => index + columns,
  Home: () => 0,
  End: (_, count) => count - 1,
}

export const movedIn = (
  key: string,
  index: number,
  count: number,
  columns: number,
): Option.Option<number> =>
  Option.filter(
    Option.map(Option.fromNullishOr(moves[key]), (move) => move(index, count, columns)),
    (next) => next >= 0 && next < count,
  )
