import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"
import { GridView } from "./PickerKit.tsx"

type Setup = {
  readonly level?: Headless.Calendar.Level
  readonly minLevel?: Headless.Calendar.Level
  readonly maxLevel?: Headless.Calendar.Level
  readonly static?: boolean
  readonly onToday?: boolean
}

export const Levels = ({ onToday, ...setup }: Setup = {}) =>
  Effect.fn("Levels")(
    function* () {
      const value = yield* UiState.make("picked", Schema.String, "")
      const calendar = yield* Headless.Calendar.make({
        ...setup,
        ...(onToday === true ? {} : { initialPage: "2026-11" }),
        label: "Due",
        autoFocus: false,
        value: { value, onAsk: (next) => UiState.set(value, next) },
      })
      const days = calendar.weeks.flatMap((week) => week.days)

      return {
        ...calendar,
        picked: UiState.value(value),
        firstDate: calendar.weeks[0]?.days[0]?.date ?? calendar.page,
        firstDay: calendar.weeks[0]?.days[0]?.day ?? calendar.next,
        marks: days.map((day) => ({
          index: day.index,
          date: day.date,
          today: Reactive.map(day.isToday, (is) => (is ? "" : null)),
        })),
      }
    },
    Effect.map(
      View.of((calendar) => (
        <main>
          <button use={calendar.climb}>{calendar.levelTitle}</button>
          <output aria-label="Level">{calendar.level}</output>
          <output aria-label="Page">{calendar.page}</output>
          <output aria-label="Picked">{calendar.picked}</output>
          <output aria-label="First date">{calendar.firstDate}</output>
          <button use={calendar.firstDay}>first</button>
          <ol aria-label="Marks">
            {calendar.marks.map((mark) => (
              <li key={mark.index} data-today={mark.today}>
                {mark.date}
              </li>
            ))}
          </ol>
          <GridView grid={calendar.months} />
          <GridView grid={calendar.years} />
        </main>
      )),
    ),
  )
