import { Effect, Schema } from "effect"
import { Props, UiState, View } from "spar"
import type { Action, Reactive } from "spar"
import { Choice } from "./Listbox.tsx"
import { pressedAfter } from "./ToggleGroup.tsx"

type Values = ReadonlyArray<string>

export const isSome = (value: Values, all: Values): boolean =>
  value.length > 0 && value.length < all.length

export const allAfter = (value: Values, all: Values, kept: Values): Values => {
  if (value.length === 0) return isSome(kept, all) ? kept : all

  return value.length === all.length ? [] : all
}

export const CheckboxGroup = Effect.fn("CheckboxGroup")(
  function* (props: {
    readonly id: string
    readonly label: string
    readonly all: string | null
    readonly choices: ReadonlyArray<Choice>
    readonly value: Reactive.Reactive<Values>
    readonly onChange: (value: Values) => Action
  }) {
    const kept = yield* UiState.make("kept", Schema.Array(Schema.String), [])
    const values = props.choices.map((choice) => choice.value)
    const pressedAll = Effect.fnUntraced(function* () {
      const now = yield* props.value.get
      const before = yield* kept.get

      return [
        isSome(now, values) ? UiState.set(kept, now) : [],
        props.onChange(allAfter(now, values, before)),
      ]
    })

    return {
      id: props.id,
      label: props.label,
      all: props.all,
      choices: props.choices,
      count: values.length,
      controls: values.map((value) => `${props.id}-${value}`).join(" "),
      value: UiState.value(props.value),
      onAll: pressedAll(),
      onToggle: (value: string) =>
        Effect.map(props.value.get, (now) => props.onChange(pressedAfter(now, value, true))),
    }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-field" role="group" aria-labelledby={`${props.id}-label`}>
        <span id={`${props.id}-label`}>{props.label}</span>
        {props.all === null ? null : (
          <label class="spar-check" for={`${props.id}-all`}>
            <input
              id={`${props.id}-all`}
              type="checkbox"
              aria-controls={props.controls}
              checked={props.value.length === props.count}
              indeterminate={props.value.length > 0 && props.value.length < props.count}
              onChange={props.onAll}
            />
            {props.all}
          </label>
        )}
        {props.choices.map((choice) => (
          <label key={choice.value} class="spar-check" for={`${props.id}-${choice.value}`}>
            <input
              id={`${props.id}-${choice.value}`}
              type="checkbox"
              name={props.id}
              value={choice.value}
              checked={props.value.includes(choice.value)}
              onChange={() => props.onToggle(choice.value)}
            />
            {choice.label}
          </label>
        ))}
      </div>
    )),
  ),
  Props.of({
    id: Schema.String,
    label: Schema.String,
    all: Schema.NullOr(Schema.String),
    choices: Schema.Array(Choice),
    value: Props.Reactive(Schema.Array(Schema.String)),
    onChange: Props.Callback(Schema.Array(Schema.String)),
  }),
)
