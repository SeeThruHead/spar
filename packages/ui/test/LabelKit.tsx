import { DateTime, Effect } from "effect"
import { View } from "spar"
import * as Headless from "../src/headless/index.ts"

const plainDay = (day: string): string =>
  DateTime.formatUtc(DateTime.makeUnsafe(`${day}T00:00:00Z`), {
    locale: "en-GB",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

export const Labeled = Effect.fn("Labeled")(
  function* () {
    return yield* Headless.RangeCalendar.make({
      label: "Stay",
      autoFocus: false,
      value: null,
      initialPage: "2026-11",
      dayLabel: plainDay,
    })
  },
  Effect.map(
    View.of((props) => (
      <section use={props.group}>
        <div use={props.grid}>
          {props.weeks.map((week) => (
            <div key={week.first} role="row">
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
