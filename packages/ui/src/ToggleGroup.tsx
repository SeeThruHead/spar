import { Effect, Schema } from "effect"
import type { Array } from "effect"
import { Props, View } from "spar"
import type { Action, Reactive } from "spar"
import { Choice, Values } from "./headless/Choice.ts"
import * as Headless from "./headless/ToggleGroup.ts"

export const ToggleGroup = Effect.fn("ToggleGroup")(
  function* (props: {
    readonly label: string
    readonly several: boolean
    readonly choices: Array.NonEmptyReadonlyArray<Choice>
    readonly value: Reactive.Reactive<Values>
    readonly onChange: (pressed: Values) => Action
  }) {
    return yield* Headless.make({
      label: props.label,
      several: props.several,
      choices: props.choices,
      value: { value: props.value, onAsk: props.onChange },
    })
  },
  Effect.map(
    View.of(({ group, choices }) => (
      <div use={group} class="spar-toggle-group">
        {choices.map((choice) => (
          <button key={choice.value} use={choice.part} class="spar-toggle">
            {choice.label}
          </button>
        ))}
      </div>
    )),
  ),
  Props.of({
    label: Schema.String,
    several: Schema.Boolean,
    choices: Schema.NonEmptyArray(Choice),
    value: Props.Reactive(Values),
    onChange: Props.Callback(Values),
  }),
)
