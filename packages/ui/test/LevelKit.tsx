import { Effect } from "effect"
import { View } from "spar"
import * as Headless from "../src/headless/index.ts"
import { GridView } from "./PickerKit.tsx"

export const Levels = Effect.fn("Levels")(
  function* () {
    const calendar = yield* Headless.Calendar.make({
      label: "Due",
      autoFocus: false,
      value: null,
      initialPage: "2026-11",
    })

    return calendar
  },
  Effect.map(
    View.of((calendar) => (
      <main>
        <button use={calendar.climb}>{calendar.levelTitle}</button>
        <output aria-label="Level">{calendar.level}</output>
        <output aria-label="Page">{calendar.page}</output>
        <GridView grid={calendar.months} />
        <GridView grid={calendar.years} />
      </main>
    )),
  ),
)
