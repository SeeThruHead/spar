import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import { Calendar } from "../src/index.ts"
import * as Headless from "../src/headless/index.ts"
import { MonthView } from "../src/Month.tsx"

export const BoundedDay = Effect.fn("BoundedDay")(
  function* () {
    const day = yield* UiState.make("day", Schema.String, "2026-11-20")

    return {
      day,
      calendar: yield* View.mount(Calendar, {
        label: "Due date",
        value: day,
        autoFocus: false,
        onChange: (picked) => UiState.set(day, picked),
        earliest: "2026-11-24",
        latest: "2026-12-05",
      }),
    }
  },
  Effect.map(({ day, calendar }) => (
    <main>
      {calendar}
      <output aria-label="Picked day">{day}</output>
    </main>
  )),
)

export const BoundedRange = Effect.fn("BoundedRange")(
  function* () {
    const days = yield* UiState.make("days", Headless.RangeCalendar.DateRange, {
      start: "2026-11-25",
      end: "2026-11-25",
    })

    return yield* Headless.RangeCalendar.make({
      label: "Away",
      autoFocus: false,
      value: { value: days, onAsk: (next) => UiState.set(days, next) },
      bounds: { earliest: "2026-11-24", latest: "2026-11-27" },
    })
  },
  Effect.map(View.of(MonthView)),
)
