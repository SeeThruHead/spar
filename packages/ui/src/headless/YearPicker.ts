import { DateTime, Effect, Schema } from "effect"
import { Held } from "spar"
import type { Bounds } from "../days.ts"
import { decadeStart, decadeTitle, shiftedYear, yearsIn } from "../periods.ts"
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
  const held = yield* Held.make("year", Schema.String, "", options.value)
  const picked = yield* held.get
  const startingYear = picked === "" ? yield* thisYear : picked
  const startingPage = decadeStart(startingYear)
  const grid = yield* periodGrid({
    name: "years",
    label: options.label,
    count: 10,
    columns: 3,
    paging: options,
    startingPage,
    periodsOf: yearsIn,
    shifted: (decade, by) => shiftedYear(decadeStart(decade), by * 10),
    titleOf: decadeTitle,
    turns: { previous: "Previous decade", next: "Next decade" },
    selected: held.value,
    bounds: options.bounds ?? {},
    autoFocus: options.autoFocus,
    onPick: (year) => held.ask(year, "choose"),
  })

  return { ...grid, value: held.value }
})
