import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import { Calendar, DatePicker, DateRangePicker, RangeCalendar } from "../src/index.ts"
import type { Dates } from "../src/index.ts"
import { DateRange } from "../src/headless/RangeCalendar.ts"

type Given = {
  readonly which: "calendar" | "range" | "picker" | "range picker"
  readonly start: string
  readonly dates: Dates
}

export const CalendarGaps = Effect.fn("CalendarGaps")(
  function* ({ which, start, dates }: Given) {
    const day = yield* UiState.make("day", Schema.String, start)
    const range = yield* UiState.make("range", DateRange, { start, end: start })

    return {
      which,
      dates,
      day,
      range,
      said: Reactive.map(range, (now) => `${now.start} ${now.end}`),
      onDay: (next: string) => UiState.set(day, next),
      onRange: (next: DateRange) => UiState.set(range, next),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        {props.which === "calendar" ? (
          <Calendar
            label="Due"
            value={props.day}
            autoFocus={false}
            dates={props.dates}
            onChange={props.onDay}
          />
        ) : null}
        {props.which === "range" ? (
          <RangeCalendar
            label="Away"
            value={props.range}
            autoFocus={false}
            dates={props.dates}
            onChange={props.onRange}
          />
        ) : null}
        {props.which === "picker" ? (
          <DatePicker
            label="Due"
            name="due"
            value={props.day}
            dates={props.dates}
            onChange={props.onDay}
          />
        ) : null}
        {props.which === "range picker" ? (
          <DateRangePicker
            label="Away"
            name="away"
            value={props.range}
            dates={props.dates}
            onChange={props.onRange}
          />
        ) : null}
        <output aria-label="day">{props.day}</output>
        <output aria-label="range">{props.said}</output>
      </main>
    )),
  ),
)
