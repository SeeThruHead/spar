import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

export const LockedTimes = Effect.fn("LockedTimes")(
  function* () {
    const time = yield* UiState.make("time", Schema.String, "08:30:00")
    const given = { value: time, onAsk: (next: string) => UiState.set(time, next) }
    const shut = yield* Headless.TimeField.make({
      id: "shut",
      label: "Shut",
      value: given,
      disabled: true,
      labels: { hours: "Shut hours", minutes: "Shut minutes", clear: "Clear shut" },
    })
    const fixed = yield* Headless.TimeField.make({
      id: "fixed",
      label: "Fixed",
      value: given,
      readOnly: true,
      labels: { hours: "Fixed hours", minutes: "Fixed minutes", clear: "Clear" },
    })

    return {
      both: [
        { name: "shut", field: shut },
        { name: "fixed", field: fixed },
      ],
      time: UiState.value(time),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        {props.both.map((entry) => (
          <div key={entry.name} use={entry.field.group}>
            {entry.field.fields.map((one) => (
              <span key={one.kind} use={one.part}>
                {one.text}
              </span>
            ))}
            <button use={entry.field.clear}>×</button>
            {entry.field.lists.map((list) => (
              <ul key={list.kind} use={list.part}>
                {list.options.map((option) => (
                  <li key={option.text} use={option.part}>
                    {option.text}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ))}
        <output aria-label="Time">{props.time}</output>
      </main>
    )),
  ),
)
