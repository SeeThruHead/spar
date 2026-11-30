import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Props, Reactive, UiState, View } from "spar"
import type { Action } from "spar"
import { Choice } from "./Listbox.tsx"
import { along, focusAt } from "./roving.ts"

export const pressedAfter = (
  pressed: ReadonlyArray<string>,
  value: string,
  several: boolean,
): ReadonlyArray<string> => {
  if (pressed.includes(value)) return pressed.filter((other) => other !== value)

  return several ? [...pressed, value] : [value]
}

export const ToggleGroup = Effect.fn("ToggleGroup")(
  function* (props: {
    readonly label: string
    readonly several: boolean
    readonly choices: Array.NonEmptyReadonlyArray<Choice>
    readonly value: Reactive.Reactive<ReadonlyArray<string>>
    readonly onChange: (pressed: ReadonlyArray<string>) => Action
  }) {
    const at = yield* UiState.make("at", Schema.String, props.choices[0].value)
    const handles = yield* Effect.forEach(props.choices, () => Handle.make)
    const target = yield* along
    const go = (event: KeyboardEvent, index: number): Action =>
      Option.toArray(target(event.key, index, props.choices.length)).map((next) => [
        Events.cancel(event),
        focusAt(handles, next),
      ])

    return {
      label: props.label,
      at: UiState.value(at),
      pressed: UiState.value(props.value),
      choices: Array.zip(props.choices, handles).map(([choice, handle], index) => ({
        ...choice,
        handle,
        onFocus: UiState.set(at, choice.value),
        onPress: Effect.map(props.value.get, (pressed) =>
          props.onChange(pressedAfter(pressed, choice.value, props.several)),
        ),
        onKey: (event: KeyboardEvent) => go(event, index),
      })),
    }
  },
  Effect.map(
    View.of(({ label, at, pressed, choices }) => (
      <div class="spar-toggle-group" role="group" aria-label={label}>
        {choices.map((choice) => (
          <button
            key={choice.value}
            ref={choice.handle}
            type="button"
            class="spar-toggle"
            aria-pressed={pressed.includes(choice.value)}
            tabIndex={at === choice.value ? 0 : -1}
            onClick={choice.onPress}
            onFocus={choice.onFocus}
            onKeydown={choice.onKey}
          >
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
    value: Props.Reactive(Schema.Array(Schema.String)),
    onChange: Props.Callback(Schema.Array(Schema.String)),
  }),
)
