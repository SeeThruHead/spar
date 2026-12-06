import { Effect } from "effect"
import { View } from "spar"
import * as Headless from "../src/headless/index.ts"
import { GridView } from "./PickerKit.tsx"

type Setup = {
  readonly level?: Headless.Calendar.Level
  readonly minLevel?: Headless.Calendar.Level
  readonly maxLevel?: Headless.Calendar.Level
  readonly static?: boolean
}

export const Levels = (setup: Setup = {}) =>
  Effect.fn("Levels")(
    function* () {
      const calendar = yield* Headless.Calendar.make({
        ...setup,
        label: "Due",
        autoFocus: false,
        value: null,
        initialPage: "2026-11",
      })

      return {
        ...calendar,
        firstDate: calendar.weeks[0]?.days[0]?.date ?? calendar.page,
        firstDay: calendar.weeks[0]?.days[0]?.day ?? calendar.next,
      }
    },
    Effect.map(
      View.of((calendar) => (
        <main>
          <button use={calendar.climb}>{calendar.levelTitle}</button>
          <output aria-label="Level">{calendar.level}</output>
          <output aria-label="Page">{calendar.page}</output>
          <output aria-label="First date">{calendar.firstDate}</output>
          <button use={calendar.firstDay}>first</button>
          <GridView grid={calendar.months} />
          <GridView grid={calendar.years} />
        </main>
      )),
    ),
  )
