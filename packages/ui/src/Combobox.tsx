import { Effect, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Action, Reactive } from "spar"
import { Choice, Filter } from "./headless/Choice.ts"
import * as Headless from "./headless/Combobox.ts"
import { matchingOf } from "./headless/matchingProps.ts"
import { SuggestionList } from "./SuggestionList.tsx"

export const Combobox = Effect.fn("Combobox")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
    readonly value: Reactive.Reactive<string>
    readonly onChange: (given: string) => Action
    readonly filter?: Filter
    readonly locale?: string
    readonly empty?: string
    readonly open?: Held.Given<boolean>
  }) {
    const combobox = yield* Headless.make({
      ...matchingOf(props),
      label: props.label,
      name: props.name,
      choices: props.choices,
      value: { value: props.value, onAsk: props.onChange },
      open: props.open ?? null,
    })

    return { combobox, open: combobox.open }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <input use={props.combobox.input} class="spar-combobox" />
        <button use={props.combobox.clear} class="spar-combobox-clear">
          ×
        </button>
        <input use={props.combobox.field} />
        <span use={props.combobox.status} class="spar-combobox-status">
          {props.combobox.said}
        </span>
        {props.open ? <SuggestionList list={props.combobox} /> : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    choices: Schema.Array(Choice),
    value: Props.Reactive(Schema.String),
    onChange: Props.Callback(Schema.String),
    filter: Schema.optionalKey(Filter),
    locale: Schema.optionalKey(Schema.String),
    empty: Schema.optionalKey(Schema.String),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
