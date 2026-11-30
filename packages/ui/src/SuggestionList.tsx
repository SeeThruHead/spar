import { Effect, pipe } from "effect"
import { Props, UiState, View } from "spar"
import type { Reactive } from "spar"
import { Choice } from "./headless/Choice.ts"
import * as Headless from "./headless/suggesting.ts"

const Option = Effect.fn("SuggestionOption")(
  function* (props: {
    readonly list: Headless.Suggesting
    readonly choice: Reactive.Reactive<Choice>
  }) {
    const part = yield* Headless.option(props.list, props.choice)

    return { part, choice: UiState.value(props.choice) }
  },
  Effect.map(View.of(({ part, choice }) => <li use={part}>{choice.label}</li>)),
  Props.of({ list: Headless.Suggesting, choice: Props.Reactive(Choice) }),
)

export const SuggestionList = pipe(
  Effect.fn("SuggestionList")(
    function* ({ list }: { readonly list: Headless.Suggesting }) {
      const popup = yield* Headless.popup(list)

      return { popup, list, shown: UiState.value(list.shown) }
    },
    Effect.map(
      View.of((props) => (
        <ul use={props.popup} class="spar-menu spar-listbox">
          {props.shown.map((choice) => (
            <Option key={choice.value} list={props.list} choice={View.live(choice)} />
          ))}
        </ul>
      )),
    ),
    Props.of({ list: Headless.Suggesting }),
  ),
  View.portal,
)
