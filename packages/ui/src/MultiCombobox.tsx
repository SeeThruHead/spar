import { Effect, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Action, Reactive } from "spar"
import { Choice, Filter, Values } from "./headless/Choice.ts"
import * as Headless from "./headless/Combobox.ts"
import { matchingOf } from "./headless/matchingProps.ts"
import { SuggestionList } from "./SuggestionList.tsx"

export const MultiCombobox = Effect.fn("MultiCombobox")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
    readonly value: Reactive.Reactive<Values>
    readonly onChange: (given: Values) => Action
    readonly filter?: Filter
    readonly locale?: string
    readonly empty?: string
    readonly open?: Held.Given<boolean>
  }) {
    const combobox = yield* Headless.makeSeveral({
      ...matchingOf(props),
      label: props.label,
      name: props.name,
      choices: props.choices,
      value: { value: props.value, onAsk: props.onChange },
      open: props.open ?? null,
    })

    return { combobox, name: props.name, values: combobox.value, open: combobox.open }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor spar-chips">
        {props.values.map((value) => (
          <span key={value} class="spar-chip">
            {props.combobox.chipOf(value)}
            <button use={props.combobox.remove(value)}>×</button>
            <input use={Headless.fieldOf(props.name, value)} />
          </span>
        ))}
        <input use={props.combobox.input} class="spar-combobox" />
        <button use={props.combobox.clear} class="spar-combobox-clear">
          ×
        </button>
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
    value: Props.Reactive(Values),
    onChange: Props.Callback(Values),
    filter: Schema.optionalKey(Filter),
    locale: Schema.optionalKey(Schema.String),
    empty: Schema.optionalKey(Schema.String),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
