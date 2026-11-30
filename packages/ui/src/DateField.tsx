import { Effect, Schema } from "effect"
import { Props, View } from "spar"
import type { Action, Reactive } from "spar"
import * as Headless from "./headless/DateField.ts"

export const DateField = Effect.fn("DateField")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly name: string
    readonly locale: string
    readonly value: Reactive.Reactive<string>
    readonly onChange: (iso: string) => Action
  }) {
    const parts = yield* Headless.make({
      id: props.id,
      name: props.name,
      locale: props.locale,
      value: { value: props.value, onAsk: props.onChange },
    })

    return { label: props.label, parts }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-field">
        <label use={props.parts.label}>{props.label}</label>
        <input use={props.parts.input} />
        <input use={props.parts.field} />
        <p use={props.parts.hint} class="spar-hint">
          {props.parts.pattern}
        </p>
        <p use={props.parts.alert} class="spar-problem">
          {props.parts.problem}
        </p>
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    name: Schema.String,
    locale: Schema.String,
    value: Props.Reactive(Schema.String),
    onChange: Props.Callback(Schema.String),
  }),
)
