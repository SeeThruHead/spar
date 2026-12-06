import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

export const Times = Effect.fn("Times")(
  function* () {
    const time = yield* UiState.make("time", Schema.String, "")
    const field = yield* Headless.TimeField.make({
      id: "start",
      label: "Start",
      value: { value: time, onAsk: (next) => UiState.set(time, next) },
      format: "12h",
      withSeconds: true,
      min: "09:00:00",
      max: "17:30:00",
      steps: { minutes: 15 },
    })
    const plain = yield* Headless.TimeField.make({
      id: "end",
      label: "End",
      value: null,
      labels: { hours: "End hours", minutes: "End minutes" },
    })

    return {
      ...field,
      time: UiState.value(time),
      onSet: UiState.set(time, "21:05:09"),
      plain: plain.fields,
      ended: plain.value,
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <div use={props.group}>
          {props.fields.map((field) => (
            <span key={field.kind} use={field.part}>
              {field.text}
            </span>
          ))}
          <button use={props.clear}>×</button>
        </div>
        {props.lists.map((list) => (
          <ul key={list.kind} use={list.part}>
            {list.options.map((option) => (
              <li key={option.text} use={option.part}>
                {option.text}
              </li>
            ))}
          </ul>
        ))}
        <output aria-label="Time">{props.time}</output>
        <button onClick={props.onSet}>Evening</button>
        {props.plain.map((field) => (
          <span key={field.kind} use={field.part}>
            {field.text}
          </span>
        ))}
        <output aria-label="Ended">{props.ended}</output>
      </main>
    )),
  ),
)
