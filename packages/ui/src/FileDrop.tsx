import { Effect, Schema } from "effect"
import { Props, View } from "spar"
import type { Action } from "spar"
import * as Field from "./headless/Field.ts"
import * as Headless from "./headless/FileDrop.ts"

export const FileDrop = Effect.fn("FileDrop")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly hint: string
    readonly accept: string
    readonly several: boolean
    readonly onFiles: (files: ReadonlyArray<File>) => Action
  }) {
    const parts = yield* Headless.make(props)

    return {
      label: props.label,
      hint: props.hint,
      parts,
      alert: Field.problem(props.id),
    }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-field">
        <label
          use={props.parts.zone}
          class={{ "spar-drop": true, "spar-drop-over": props.parts.over }}
        >
          <span>{props.label}</span>
          <span class="spar-hint">{props.hint}</span>
          <input use={props.parts.input} />
        </label>
        <p use={props.alert} class="spar-problem">
          {props.parts.problem}
        </p>
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    hint: Schema.String,
    accept: Schema.String,
    several: Schema.Boolean,
    onFiles: Props.Callback(Schema.Array(Schema.instanceOf(File))),
  }),
)
