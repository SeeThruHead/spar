import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

const closed: ReadonlySet<string> = new Set(["2026-11-11", "2026-11-12"])

export const Excluded = Effect.fn("Excluded")(
  function* () {
    const day = yield* UiState.make("day", Schema.String, "2026-11-10")
    const calendar = yield* Headless.Calendar.make({
      label: "Due",
      autoFocus: false,
      value: { value: day, onAsk: (next) => UiState.set(day, next) },
      excluded: (candidate) => closed.has(candidate),
    })

    return { ...calendar, picked: UiState.value(day) }
  },
  Effect.map(
    View.of((props) => (
      <section use={props.group}>
        <output aria-label="Picked">{props.picked}</output>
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
