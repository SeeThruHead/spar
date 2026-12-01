import { Array, DateTime, Option } from "effect"

const dayOf = (iso: string): DateTime.Utc => DateTime.makeUnsafe(`${iso}T00:00:00Z`)

const isoOf = (day: DateTime.Utc): string => DateTime.formatIsoDateUtc(day)

export const monthOf = (iso: string): string => iso.slice(0, 7)

const later = (iso: string, days: number): string => isoOf(DateTime.add(dayOf(iso), { days }))

const intoWeek = (iso: string, weekStart: number): number =>
  (DateTime.getPartUtc(dayOf(iso), "weekDay") - weekStart + 7) % 7

export const dayIn = (month: string, index: number, weekStart: number): string => {
  const first = `${month}-01`

  return later(first, index - intoWeek(first, weekStart))
}

export const gridOf = (month: string, weekStart = 0): ReadonlyArray<string> =>
  Array.makeBy(42, (index) => dayIn(month, index, weekStart))

export const indexIn = (iso: string, weekStart = 0): number =>
  gridOf(monthOf(iso), weekStart).indexOf(iso)

export const shiftedMonth = (iso: string, by: number): string =>
  isoOf(DateTime.add(dayOf(iso), { months: by }))

export const daysBetween = (from: string, to: string): ReadonlyArray<string> =>
  Array.unfold(from, (day) => (day > to ? Option.none() : Option.some([day, later(day, 1)])))

const moves: Readonly<Record<string, (iso: string, weekStart: number) => string>> = {
  ArrowLeft: (iso) => later(iso, -1),
  ArrowRight: (iso) => later(iso, 1),
  ArrowUp: (iso) => later(iso, -7),
  ArrowDown: (iso) => later(iso, 7),
  Home: (iso, weekStart) => later(iso, -intoWeek(iso, weekStart)),
  End: (iso, weekStart) => later(iso, 6 - intoWeek(iso, weekStart)),
  PageUp: (iso) => shiftedMonth(iso, -1),
  PageDown: (iso) => shiftedMonth(iso, 1),
}

export const movedBy = (key: string, iso: string, weekStart = 0): Option.Option<string> =>
  Option.map(Option.fromNullishOr(moves[key]), (move) => move(iso, weekStart))

export const monthTitle = (month: string, locale = "en-US"): string =>
  DateTime.formatUtc(dayOf(`${month}-01`), { locale, month: "long", year: "numeric" })

export const dayTitle = (iso: string, locale = "en-US"): string =>
  DateTime.formatUtc(dayOf(iso), {
    locale,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

export const dayNumber = (iso: string, locale: string): string =>
  new Intl.NumberFormat(locale).format(Number(iso.slice(8, 10)))

const aSunday = "2026-11-01"

export const weekdays = (
  locale: string,
  weekStart: number,
): ReadonlyArray<{ readonly long: string; readonly short: string }> =>
  Array.makeBy(7, (index) => {
    const day = dayOf(later(aSunday, weekStart + index))

    return {
      long: DateTime.formatUtc(day, { locale, weekday: "long" }),
      short: DateTime.formatUtc(day, { locale, weekday: "short" }),
    }
  })

export const isoDay = (now: DateTime.DateTime, zone: DateTime.TimeZone): string =>
  DateTime.formatIsoDate(DateTime.setZone(now, zone))
