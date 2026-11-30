import { Effect, Schema } from "effect"
import { Props, View } from "spar"
import type { Action, Reactive } from "spar"
import * as Headless from "./headless/CheckboxGroup.ts"
import { Choice, Values } from "./headless/Choice.ts"

export const CheckboxGroup = Effect.fn("CheckboxGroup")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly all: string | null
    readonly choices: ReadonlyArray<Choice>
    readonly value: Reactive.Reactive<Values>
    readonly onChange: (value: Values) => Action
  }) {
    const parts = yield* Headless.make({
      id: props.id,
      choices: props.choices,
      value: { value: props.value, onAsk: props.onChange },
    })

    return { label: props.label, all: props.all, parts }
  },
  Effect.map(
    View.of((props) => (
      <div use={props.parts.group} class="spar-field">
        <span use={props.parts.label}>{props.label}</span>
        {props.all === null ? null : (
          <label use={props.parts.allLabelled} class="spar-check">
            <input use={props.parts.all} />
            {props.all}
          </label>
        )}
        {props.parts.choices.map((choice) => (
          <label key={choice.value} use={choice.labelled} class="spar-check">
            <input use={choice.input} />
            {choice.label}
          </label>
        ))}
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    all: Schema.NullOr(Schema.String),
    choices: Schema.Array(Choice),
    value: Props.Reactive(Values),
    onChange: Props.Callback(Values),
  }),
)
