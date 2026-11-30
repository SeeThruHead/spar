import { Effect, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Action, Reactive } from "spar"
import { Choice, Values } from "./headless/Choice.ts"
import * as Headless from "./headless/Listbox.ts"
import { ListboxList } from "./ListboxList.tsx"

export const MultiListbox = Effect.fn("MultiListbox")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
    readonly placeholder?: string
    readonly value: Reactive.Reactive<Values>
    readonly onChange: (given: Values) => Action
    readonly open?: Held.Given<boolean>
  }) {
    const listbox = yield* Headless.makeSeveral({
      label: props.label,
      name: props.name,
      choices: props.choices,
      placeholder: props.placeholder ?? "",
      value: { value: props.value, onAsk: props.onChange },
      open: props.open ?? null,
    })

    return { listbox, name: props.name, values: listbox.value, open: listbox.open }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <button use={props.listbox.trigger} class="spar-button spar-quiet spar-listbox-button">
          {props.listbox.text}
        </button>
        {props.values.map((value) => (
          <input key={value} use={Headless.fieldOf(props.name, value)} />
        ))}
        {props.open ? <ListboxList listbox={props.listbox} /> : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    choices: Schema.Array(Choice),
    placeholder: Schema.optionalKey(Schema.String),
    value: Props.Reactive(Values),
    onChange: Props.Callback(Values),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
