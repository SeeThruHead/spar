import { DateTime, Effect, Schema } from "effect"
import { Held, Reactive } from "spar"
import type { Action } from "spar"
import type { Bounds } from "../days.ts"
import { monthsIn, shiftedYear } from "../periods.ts"
import { periodGrid } from "./periodGrid.ts"
import type { Paging } from "./periodGrid.ts"
import { Span, ignored, noSpan, one, pickingSpan } from "./picked.ts"
import type { Picked } from "./picked.ts"

export type { Paging } from "./periodGrid.ts"

export const MonthRange = Span

export type MonthRange = Span

type Layout = Paging & {
  readonly label: string
  readonly autoFocus: boolean
  readonly bounds?: Bounds
}

type Options<A> = Layout & { readonly value: Held.Given<A> | null }

const thisYear = Effect.map(DateTime.now, (now) => String(DateTime.getPartUtc(now, "year")))

const months = Effect.fnUntraced(function* (
  options: Layout,
  marks: {
    readonly picked: Reactive.Reactive<Picked>
    readonly several: boolean
    readonly onPick: (month: string) => Action
    readonly onSeen: (month: string) => Action
  },
) {
  const { first } = yield* marks.picked.get

  return yield* periodGrid({
    ...marks,
    name: "months",
    label: options.label,
    count: 12,
    columns: 3,
    paging: options,
    startingPage: first === "" ? yield* thisYear : first.slice(0, 4),
    periodsOf: monthsIn,
    shifted: shiftedYear,
    titleOf: (year) => year,
    turns: { previous: "Previous year", next: "Next year" },
    bounds: options.bounds ?? {},
    autoFocus: options.autoFocus,
  })
})

export const make = Effect.fnUntraced(function* (options: Options<string>) {
  const held = yield* Held.make("month", Schema.String, "", options.value)
  const grid = yield* months(options, {
    picked: Reactive.map(held.value, one),
    several: false,
    onPick: (month) => held.ask(month, "choose"),
    onSeen: ignored,
  })

  return { ...grid, value: held.value }
})

export const makeRange = Effect.fnUntraced(function* (options: Options<MonthRange>) {
  const held = yield* Held.make("months", MonthRange, noSpan, options.value)
  const span = yield* pickingSpan(held)
  const grid = yield* months(options, { ...span, several: true })

  return { ...grid, value: held.value }
})
