import { DateTime, Effect, Schema } from "effect"
import { Held } from "spar"
import type { Bounds } from "../days.ts"
import { monthsIn, shiftedYear } from "../periods.ts"
import { periodGrid } from "./periodGrid.ts"
import type { Paging } from "./periodGrid.ts"

export type { Paging } from "./periodGrid.ts"

const thisYear = Effect.map(DateTime.now, (now) => String(DateTime.getPartUtc(now, "year")))

export const make = Effect.fnUntraced(function* (
  options: Paging & {
    readonly label: string
    readonly autoFocus: boolean
    readonly value: Held.Given<string> | null
    readonly bounds?: Bounds
  },
) {
  const held = yield* Held.make("month", Schema.String, "", options.value)
  const picked = yield* held.get
  const startingPage = picked === "" ? yield* thisYear : picked.slice(0, 4)
  const grid = yield* periodGrid({
    name: "months",
    label: options.label,
    count: 12,
    columns: 3,
    paging: options,
    startingPage,
    periodsOf: monthsIn,
    shifted: shiftedYear,
    titleOf: (year) => year,
    turns: { previous: "Previous year", next: "Next year" },
    selected: held.value,
    bounds: options.bounds ?? {},
    autoFocus: options.autoFocus,
    onPick: (month) => held.ask(month, "choose"),
  })

  return { ...grid, value: held.value }
})
