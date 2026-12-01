import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import { Calendar, DatePicker, RangeCalendar } from "@spar/ui"
import type { DateRange, Dates } from "@spar/ui"

const Days = Schema.Struct({ start: Schema.String, end: Schema.String })

const german: Dates = {
  locale: "de",
  weekStart: 1,
  min: "2026-11-10",
  max: "2026-12-20",
  words: {
    previous: "Voriger Monat",
    next: "Nächster Monat",
    pick: "Datum wählen",
    pickRange: "Zeitraum wählen",
    to: "bis",
  },
}

const holidays = new Set(["2026-11-26", "2026-11-27"])

const working: Dates = { isUnavailable: (day) => holidays.has(day) }

export const CalendarOptionsStory = Effect.fn("CalendarOptionsStory")(
  function* () {
    const day = yield* UiState.make("day", Schema.String, "2026-11-12")
    const away = yield* UiState.make("away", Days, { start: "2026-11-02", end: "2026-11-03" })

    return {
      day,
      away,
      awaySaid: Reactive.map(away, ({ start, end }) => `${start} ${end}`),
      german,
      working,
      onDay: (next: string) => UiState.set(day, next),
      onAway: (next: DateRange) => UiState.set(away, next),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Calendar options</h1>
        <Calendar
          label="Fällig"
          value={props.day}
          autoFocus={false}
          dates={props.german}
          onChange={props.onDay}
        />
        <RangeCalendar
          label="Away"
          value={props.away}
          autoFocus={false}
          dates={props.working}
          onChange={props.onAway}
        />
        <DatePicker
          label="Termin"
          name="due"
          value={props.day}
          dates={props.german}
          onChange={props.onDay}
        />
        <p>
          Day: <output aria-label="The day">{props.day}</output>
        </p>
        <p>
          Away: <output aria-label="The days">{props.awaySaid}</output>
        </p>
      </section>
    )),
  ),
)
