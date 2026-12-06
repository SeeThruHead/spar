import { Array, Schema } from "effect"

export type Format = "12h" | "24h"

export const Period = Schema.Literals(["AM", "PM"])

export type Period = typeof Period.Type

export const Kind = Schema.Literals(["hours", "minutes", "seconds", "period"])

export type Kind = typeof Kind.Type

export type Numeric = Exclude<Kind, "period">

export const Parts = Schema.Struct({
  hours: Schema.NullOr(Schema.Int),
  minutes: Schema.NullOr(Schema.Int),
  seconds: Schema.NullOr(Schema.Int),
  period: Schema.NullOr(Period),
})

export type Parts = typeof Parts.Type

export type Shape = { readonly format: Format; readonly withSeconds: boolean }

export type Range = { readonly low: number; readonly high: number }

export const empty: Parts = { hours: null, minutes: null, seconds: null, period: null }

export const kindsOf = ({ format, withSeconds }: Shape): ReadonlyArray<Kind> => [
  "hours",
  "minutes",
  ...(withSeconds ? (["seconds"] as const) : []),
  ...(format === "12h" ? (["period"] as const) : []),
]

export const rangeOf = (kind: Numeric, format: Format): Range => {
  if (kind !== "hours") return { low: 0, high: 59 }

  return format === "12h" ? { low: 1, high: 12 } : { low: 0, high: 23 }
}

export const padded = (number: number): string => String(number).padStart(2, "0")

const written = /^\d\d:\d\d(:\d\d)?$/

const hoursOf = (hours: number, format: Format): number => {
  if (format === "24h") return hours

  return hours % 12 === 0 ? 12 : hours % 12
}

const periodOf = (hours: number, format: Format): Period | null => {
  if (format === "24h") return null

  return hours < 12 ? "AM" : "PM"
}

export const partsOf = (value: string, format: Format): Parts => {
  if (!written.test(value)) return empty

  const hours = Number(value.slice(0, 2))

  return {
    hours: hoursOf(hours, format),
    minutes: Number(value.slice(3, 5)),
    seconds: Number(value.slice(6, 8)),
    period: periodOf(hours, format),
  }
}

const dayHours = (hours: number, period: Period | null, format: Format): number => {
  if (format === "24h") return hours

  return (hours % 12) + (period === "PM" ? 12 : 0)
}

const secondsKept = (seconds: number | null, withSeconds: boolean): number | null =>
  withSeconds ? seconds : 0

const hasPeriod = (period: Period | null, format: Format): boolean =>
  format === "24h" || period !== null

export const valueOf = ({ hours, minutes, seconds, period }: Parts, shape: Shape): string => {
  const kept = secondsKept(seconds, shape.withSeconds)
  if (hours === null || minutes === null || kept === null) return ""
  if (!hasPeriod(period, shape.format)) return ""

  return [dayHours(hours, period, shape.format), minutes, kept].map(padded).join(":")
}

export type Bounds = { readonly min?: string; readonly max?: string }

export const clampedTime = (value: string, { min, max }: Bounds): string => {
  if (value === "") return value
  if (min !== undefined && value < min) return min
  if (max !== undefined && value > max) return max

  return value
}

export type Typed = { readonly value: number | null; readonly digit: number | null }

const isWithin = (number: number, { low, high }: Range): boolean => number >= low && number <= high

const pairedWith = (first: number | null, digit: number, range: Range): number | null => {
  if (first === null) return null

  const both = first * 10 + digit

  return isWithin(both, range) ? both : null
}

const started = (digit: number, range: Range): Typed => {
  if (digit * 10 > range.high) return { value: digit, digit: null }

  return { value: digit >= range.low ? digit : null, digit }
}

export const typedDigit = (first: number | null, digit: number, range: Range): Typed => {
  const both = pairedWith(first, digit, range)

  return both === null ? started(digit, range) : { value: both, digit: null }
}

export const stepped = (now: number | null, by: number, range: Range): number => {
  if (now === null) return by > 0 ? range.low : range.high

  const span = range.high - range.low + 1

  return range.low + ((((now - range.low + by) % span) + span) % span)
}

export const choicesOf = (range: Range, step: number): ReadonlyArray<number> =>
  Array.range(0, Math.floor((range.high - range.low) / step)).map(
    (index) => range.low + index * step,
  )
