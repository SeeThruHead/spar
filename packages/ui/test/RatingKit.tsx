import { Effect, Schema } from "effect"
import { Form, Reactive, View } from "spar"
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
    const rating = yield* Headless.RadioGroup.manual("stars", field, choices)

    return {
      group: Headless.RadioGroup.group("stars", field),
      label: Headless.RadioGroup.label("stars"),
      choices: rating.choices,
      previewed: Reactive.map(rating.previewed, (value) => value ?? "none"),
      picked: field.value,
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
        <output aria-label="Previewed">{props.previewed}</output>
        <output aria-label="Picked">{props.picked}</output>
      </main>
    )),
  ),
)
