import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

export const Weeks = Effect.fn("Weeks")(
  function* () {
    const day = yield* UiState.make("day", Schema.String, "2026-11-01")

    return yield* Headless.Calendar.make({
      label: "Due",
      autoFocus: false,
      value: { value: day, onAsk: (next) => UiState.set(day, next) },
      week: { firstDay: 1, locale: "fr-FR" },
    })
  },
  Effect.map(
    View.of((props) => (
      <section use={props.group}>
        <h2 use={props.heading}>{props.title}</h2>
        <output aria-label="Weekdays">
          {props.weekdays.map((weekday) => weekday.short).join(" ")}
        </output>
        <div use={props.grid}>
          {props.weeks.map((week) => (
            <div key={week.first} role="row">
              <span role="rowheader">{week.number}</span>
              {week.days.map((cell) => (
                <div key={cell.index} use={cell.cell}>
                  <button use={cell.day}>{cell.text}</button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    )),
  ),
)
