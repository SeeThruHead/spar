import { DateTime, Effect, Schema } from "effect"
import { Held, Reactive } from "spar"
import type { Action } from "spar"
import type { Bounds } from "../days.ts"
import { decadeStart, decadeTitle, shiftedYear, yearsIn } from "../periods.ts"
import { periodGrid } from "./periodGrid.ts"
import type { Paging } from "./periodGrid.ts"
import { Span, ignored, noSpan, one, pickingSpan } from "./picked.ts"
import type { Picked } from "./picked.ts"

export type { Paging } from "./periodGrid.ts"

export const YearRange = Span

export type YearRange = Span

type Layout = Paging & {
  readonly label: string
  readonly autoFocus: boolean
  readonly bounds?: Bounds
}

type Options<A> = Layout & { readonly value: Held.Given<A> | null }

const thisYear = Effect.map(DateTime.now, (now) => String(DateTime.getPartUtc(now, "year")))

const years = Effect.fnUntraced(function* (
  options: Layout,
  marks: {
    readonly picked: Reactive.Reactive<Picked>
    readonly several: boolean
    readonly onPick: (year: string) => Action
    readonly onSeen: (year: string) => Action
  },
) {
  const { first } = yield* marks.picked.get

  return yield* periodGrid({
    ...marks,
    name: "years",
    label: options.label,
    count: 10,
    columns: 3,
    paging: options,
    startingPage: decadeStart(first === "" ? yield* thisYear : first),
    periodsOf: yearsIn,
    shifted: (decade, by) => shiftedYear(decadeStart(decade), by * 10),
    titleOf: decadeTitle,
    turns: { previous: "Previous decade", next: "Next decade" },
    bounds: options.bounds ?? {},
    autoFocus: options.autoFocus,
  })
})

export const make = Effect.fnUntraced(function* (options: Options<string>) {
  const held = yield* Held.make("year", Schema.String, "", options.value)
  const grid = yield* years(options, {
    picked: Reactive.map(held.value, one),
    several: false,
    onPick: (year) => held.ask(year, "choose"),
    onSeen: ignored,
  })

  return { ...grid, value: held.value }
})

export const makeRange = Effect.fnUntraced(function* (options: Options<YearRange>) {
  const held = yield* Held.make("years", YearRange, noSpan, options.value)
  const span = yield* pickingSpan(held)
  const grid = yield* years(options, { ...span, several: true })

  return { ...grid, value: held.value }
})
