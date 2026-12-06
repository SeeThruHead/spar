import { Effect, Schema } from "effect"
import { Form, Reactive, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

const Stars = Schema.Struct({ stars: Schema.String })

const choices = [
  { value: "1", label: "One star" },
  { value: "2", label: "Two stars" },
  { value: "3", label: "Three stars", disabled: true },
  { value: "4", label: "Four stars" },
]

export const Rating = Effect.fn("Rating")(
  function* () {
    const form = yield* Form.make(Stars, { stars: "" })
    const field = form.field("stars")
    const asked = yield* UiState.make("asked", Schema.String, "")
    const rating = yield* Headless.RadioGroup.manual({
      id: "stars",
      name: "stars",
      value: {
        value: field.value,
        onAsk: (next, reason) => [
          UiState.set(asked, `${next} ${reason}`),
          Effect.map(field.value.get, (now) => field.change(now === next ? "" : next)),
        ],
      },
      choices,
    })

    return {
      group: Headless.RadioGroup.group("stars", field),
      label: Headless.RadioGroup.label("stars"),
      choices: rating.choices,
      previewed: Reactive.map(rating.previewed, (value) => value ?? "none"),
      onHover: rating.preview("4"),
      picked: field.value,
      asked: UiState.value(asked),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <span use={props.label}>Stars</span>
        <div use={props.group}>
          <label>
            <input use={props.choices[0]?.input ?? []} />
            One star
          </label>
          <label>
            <input use={props.choices[1]?.input ?? []} />
            Two stars
          </label>
          <label>
            <input use={props.choices[2]?.input ?? []} />
            Three stars
          </label>
          <label>
            <input use={props.choices[3]?.input ?? []} />
            Four stars
          </label>
        </div>
        <button onClick={props.onHover}>Hover four</button>
        <output aria-label="Previewed">{props.previewed}</output>
        <output aria-label="Picked">{props.picked}</output>
        <output aria-label="Asked">{props.asked}</output>
      </main>
    )),
  ),
)
