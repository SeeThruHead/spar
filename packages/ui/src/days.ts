import { Array, DateTime, Option } from "effect"

const dayOf = (iso: string): DateTime.Utc => DateTime.makeUnsafe(`${iso}T00:00:00Z`)

const isoOf = (day: DateTime.Utc): string => DateTime.formatIsoDateUtc(day)

export const plus = (iso: string, days: number): string => isoOf(DateTime.add(dayOf(iso), { days }))

export const shortMonth = (iso: string, locale: string): string =>
  DateTime.formatUtc(dayOf(iso), { locale, month: "short" })

export const monthOf = (iso: string): string => iso.slice(0, 7)

export type Week = { readonly firstDay: number; readonly locale: string }

export const sundayFirst: Week = { firstDay: 0, locale: "en-US" }

const weekdayOf = (iso: string): number => DateTime.getPartUtc(dayOf(iso), "weekDay")

const intoWeek = (iso: string, firstDay: number): number => (weekdayOf(iso) - firstDay + 7) % 7

export const dayIn = (month: string, index: number, firstDay: number): string => {
  const first = `${month}-01`

  return plus(first, index - intoWeek(first, firstDay))
}

export const gridOf = (month: string, firstDay = 0): ReadonlyArray<string> =>
  Array.makeBy(42, (index) => dayIn(month, index, firstDay))

export const indexIn = (iso: string, firstDay = 0): number =>
  gridOf(monthOf(iso), firstDay).indexOf(iso)

export const shiftedMonth = (iso: string, by: number): string =>
  isoOf(DateTime.add(dayOf(iso), { months: by }))

const monthNumber = (month: string): number =>
  Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7))

export const sameDayIn = (month: string, iso: string): string =>
  shiftedMonth(iso, monthNumber(month) - monthNumber(monthOf(iso)))

const moves: Readonly<Record<string, (iso: string, firstDay: number) => string>> = {
  ArrowLeft: (iso) => plus(iso, -1),
  ArrowRight: (iso) => plus(iso, 1),
  ArrowUp: (iso) => plus(iso, -7),
  ArrowDown: (iso) => plus(iso, 7),
  Home: (iso, firstDay) => plus(iso, -intoWeek(iso, firstDay)),
  End: (iso, firstDay) => plus(iso, 6 - intoWeek(iso, firstDay)),
  PageUp: (iso) => shiftedMonth(iso, -1),
  PageDown: (iso) => shiftedMonth(iso, 1),
}

export type Bounds = { readonly earliest?: string; readonly latest?: string }

export const clamped = (iso: string, { earliest, latest }: Bounds): string => {
  if (earliest !== undefined && iso < earliest) return earliest
  if (latest !== undefined && iso > latest) return latest

  return iso
}

export const isAllowed = (iso: string, bounds: Bounds): boolean => clamped(iso, bounds) === iso

export const movedBy = (key: string, iso: string, firstDay = 0): Option.Option<string> =>
  Option.map(Option.fromNullishOr(moves[key]), (move) => move(iso, firstDay))

export const monthTitle = (month: string, locale = "en-US"): string =>
  DateTime.formatUtc(dayOf(`${month}-01`), { locale, month: "long", year: "numeric" })

export const dayTitle = (iso: string, locale: string): string =>
  DateTime.formatUtc(dayOf(iso), {
    locale,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

export const dayText = (iso: string, locale = "en-US"): string =>
  DateTime.formatUtc(dayOf(iso), { locale, day: "numeric", month: "long", year: "numeric" })

const aSunday = "2026-11-01"

export type Weekday = { readonly name: string; readonly short: string }

export const weekdaysOf = ({ firstDay, locale }: Week): ReadonlyArray<Weekday> =>
  Array.makeBy(7, (index) => {
    const day = dayOf(plus(aSunday, firstDay + index))

    return {
      name: DateTime.formatUtc(day, { locale, weekday: "long" }),
      short: DateTime.formatUtc(day, { locale, weekday: "short" }),
    }
  })

const daysBetween = (from: string, to: string): number =>
  (DateTime.toEpochMillis(dayOf(to)) - DateTime.toEpochMillis(dayOf(from))) / 86_400_000

export const isoWeekOf = (iso: string): number => {
  const thursday = plus(iso, 3 - intoWeek(iso, 1))

  return Math.floor(daysBetween(`${thursday.slice(0, 4)}-01-01`, thursday) / 7) + 1
}

export const rowWeek = (first: string, firstDay: number): number =>
  isoWeekOf(plus(first, (8 - firstDay) % 7))

export const dayNumber = (iso: string): string => String(Number(iso.slice(8, 10)))

export const isoDay = (day: DateTime.DateTime): string => isoOf(DateTime.toUtc(day))
