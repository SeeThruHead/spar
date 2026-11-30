import { Effect, Schema } from "effect"
import { Held, Props, UiState, View } from "spar"
import * as Headless from "./headless/Autocomplete.ts"
import { Filter } from "./headless/Choice.ts"
import { matchingOf } from "./headless/matchingProps.ts"
import { SuggestionList } from "./SuggestionList.tsx"

export const Autocomplete = Effect.fn("Autocomplete")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly suggestions: ReadonlyArray<string>
    readonly value: UiState.UiState<string>
    readonly filter?: Filter
    readonly locale?: string
    readonly empty?: string
    readonly open?: Held.Given<boolean>
  }) {
    const autocomplete = yield* Headless.make({
      ...matchingOf(props),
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
        <span use={props.autocomplete.status} class="spar-combobox-status">
          {props.autocomplete.said}
        </span>
        {props.open ? <SuggestionList list={props.autocomplete} /> : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    suggestions: Schema.Array(Schema.String),
    value: Props.State(Schema.String),
    filter: Schema.optionalKey(Filter),
    locale: Schema.optionalKey(Schema.String),
    empty: Schema.optionalKey(Schema.String),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
