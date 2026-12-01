import { Predicate, Schema } from "effect"
import { daysBetween, monthOf } from "../days.ts"

export const Words = Schema.Struct({
  previous: Schema.String,
  next: Schema.String,
  pick: Schema.String,
  pickRange: Schema.String,
  to: Schema.String,
})

export type Words = typeof Words.Type

const english: Words = {
  previous: "Previous month",
  next: "Next month",
  pick: "Pick a date",
  pickRange: "Pick dates",
  to: "to",
}

export type DayTest = (day: string) => boolean

export const DayTest: Schema.declare<DayTest> = Schema.declare((value): value is DayTest =>
  Predicate.isFunction(value),
)

export const Dates = Schema.Struct({
  locale: Schema.optionalKey(Schema.String),
  weekStart: Schema.optionalKey(Schema.Literals([0, 1, 2, 3, 4, 5, 6])),
  min: Schema.optionalKey(Schema.String),
  max: Schema.optionalKey(Schema.String),
  isUnavailable: Schema.optionalKey(DayTest),
  words: Schema.optionalKey(Words),
})

export type Dates = typeof Dates.Type

const none: DayTest = () => false

export const settled = ({
  locale = "en-US",
  weekStart = 0,
  min = "",
  max = "9999-12-31",
  isUnavailable = none,
  words = english,
}: Dates = {}) => ({ locale, weekStart, min, max, isUnavailable, words })

export type Settled = ReturnType<typeof settled>

export const clamped = (day: string, { min, max }: Settled): string => {
  if (day < min) return min

  return day > max ? max : day
}

export const isOff = (day: string, dates: Settled): boolean =>
  clamped(day, dates) !== day || dates.isUnavailable(day)

export const isUnbroken = (from: string, to: string, dates: Settled): boolean =>
  !daysBetween(from, to).some((day) => isOff(day, dates))

export const isFirstMonth = (day: string, { min }: Settled): boolean => monthOf(day) <= monthOf(min)

export const isLastMonth = (day: string, { max }: Settled): boolean => monthOf(day) >= monthOf(max)
