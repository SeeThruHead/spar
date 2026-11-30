import { Effect, Schema } from "effect"
import { Held, Props, UiState, View } from "spar"
import * as Headless from "./headless/Autocomplete.ts"
import { SuggestionList } from "./SuggestionList.tsx"

export const Autocomplete = Effect.fn("Autocomplete")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly suggestions: ReadonlyArray<string>
    readonly value: UiState.UiState<string>
    readonly open?: Held.Given<boolean>
  }) {
    const autocomplete = yield* Headless.make({
      label: props.label,
      name: props.name,
      suggestions: props.suggestions,
      value: { value: props.value, onAsk: (next) => UiState.set(props.value, next) },
      open: props.open ?? null,
    })

    return { autocomplete, open: autocomplete.open }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <input use={props.autocomplete.input} class="spar-combobox" />
        {props.open ? <SuggestionList list={props.autocomplete} /> : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    suggestions: Schema.Array(Schema.String),
    value: Props.State(Schema.String),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
