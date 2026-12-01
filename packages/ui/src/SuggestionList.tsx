import { Effect, pipe, Schema } from "effect"
import { Props, Reactive, UiState, View } from "spar"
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

const Group = Schema.Struct({ label: Schema.String, choices: Schema.Array(Choice) })

const OptionGroup = Effect.fn("SuggestionGroup")(
  function* (props: {
    readonly list: Headless.Suggesting
    readonly group: Reactive.Reactive<typeof Group.Type>
  }) {
    const { label } = yield* props.group.get

    return {
      list: props.list,
      label,
      part: Headless.group(label),
      choices: UiState.value(Reactive.map(props.group, ({ choices }) => choices)),
    }
  },
  Effect.map(
    View.of((props) => (
      <li role="none">
        {props.label === "" ? null : (
          <span class="spar-menu-label" aria-hidden="true">
            {props.label}
          </span>
        )}
        <ul use={props.part} class="spar-menu-group">
          {props.choices.map((choice) => (
            <Option key={choice.value} list={props.list} choice={View.live(choice)} />
          ))}
        </ul>
      </li>
    )),
  ),
  Props.of({ list: Headless.Suggesting, group: Props.Reactive(Group) }),
)

export const SuggestionList = pipe(
  Effect.fn("SuggestionList")(
    function* ({ list }: { readonly list: Headless.Suggesting }) {
      const popup = yield* Headless.popup(list)

      return { popup, list, groups: UiState.value(Headless.groups(list)) }
    },
    Effect.map(
      View.of((props) => (
        <ul use={props.popup} class="spar-menu spar-listbox">
          {props.groups.map((group) => (
            <OptionGroup key={group.label} list={props.list} group={View.live(group)} />
          ))}
        </ul>
      )),
    ),
    Props.of({ list: Headless.Suggesting }),
  ),
  View.portal,
)
