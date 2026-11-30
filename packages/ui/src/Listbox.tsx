import { Effect, pipe, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Action, Reactive } from "spar"
import { Choice } from "./headless/Choice.ts"
import * as Headless from "./headless/Listbox.ts"

const List = pipe(
  Effect.fn("ListboxList")(
    function* ({ listbox }: { readonly listbox: Headless.Listbox }) {
      return yield* Headless.popup(listbox)
    },
    Effect.map(
      View.of(({ part, options }) => (
        <ul use={part} class="spar-menu spar-listbox">
          {options.map((option) => (
            <li key={option.value} use={option.part}>
              {option.label}
            </li>
          ))}
        </ul>
      )),
    ),
    Props.of({ listbox: Headless.Listbox }),
  ),
  View.portal,
)

export const Listbox = Effect.fn("Listbox")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
    readonly value: Reactive.Reactive<string>
    readonly onChange: (given: string) => Action
    readonly open?: Held.Given<boolean>
  }) {
    const listbox = yield* Headless.make({
      label: props.label,
      name: props.name,
      choices: props.choices,
      value: { value: props.value, onAsk: props.onChange },
      open: props.open ?? null,
    })

    return { listbox, open: listbox.open }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <button use={props.listbox.trigger} class="spar-button spar-quiet spar-listbox-button">
          {props.listbox.text}
        </button>
        <input use={props.listbox.field} />
        {props.open ? <List listbox={props.listbox} /> : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    choices: Schema.Array(Choice),
    value: Props.Reactive(Schema.String),
    onChange: Props.Callback(Schema.String),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
