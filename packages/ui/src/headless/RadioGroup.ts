import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Part, Reactive, UiState } from "spar"
import type { Action, Form } from "spar"
import { along, focusAt } from "../roving.ts"
import { isOff } from "./Choice.ts"
import type { Choice } from "./Choice.ts"

type Field = Form.Field<string>

export const group = (id: string, field: Field): Part.Part =>
  Part.make({
    role: "radiogroup",
    "aria-labelledby": `${id}-label`,
    "aria-describedby": `${id}-problem`,
    "aria-invalid": field.invalid,
  })

export const label = (id: string): Part.Part => Part.make({ id: `${id}-label` })

export const problem = (id: string): Part.Part => Part.make({ id: `${id}-problem`, role: "alert" })

export const labelled = (id: string, choice: Choice): Part.Part =>
  Part.make({ for: `${id}-${choice.value}` })

export const input = (id: string, field: Field, choice: Choice): Part.Part =>
  Part.make({
    id: `${id}-${choice.value}`,
    type: "radio",
    name: field.name,
    value: choice.value,
    checked: Reactive.map(field.value, (picked) => picked === choice.value),
    onChange: field.change(choice.value),
    onBlur: field.touch,
  })

export const manual = Effect.fnUntraced(function* (
  id: string,
  field: Field,
  choices: ReadonlyArray<Choice>,
) {
  const previewed = yield* UiState.make("previewed", Schema.NullOr(Schema.String), null)
  const open = choices.filter((choice) => !isOff(choice))
  const handles = yield* Effect.forEach(choices, () => Handle.make)
  const target = yield* along
  const moved = (event: KeyboardEvent, choice: Choice): Action =>
    Option.match(target(event.key, open.indexOf(choice), open.length), {
      onNone: () => (event.key === "Enter" ? field.change(choice.value) : []),
      onSome: (next) => [
        Events.cancel(event),
        Option.toArray(Array.get(open, next)).map((to) => focusAt(handles, choices.indexOf(to))),
      ],
    })

  return {
    previewed: UiState.value(previewed),
    choices: Array.zip(choices, handles).map(([choice, handle]) => ({
      ...choice,
      input: Part.make({
        ref: handle,
        id: `${id}-${choice.value}`,
        type: "radio",
        name: field.name,
        value: choice.value,
        disabled: isOff(choice),
        checked: Reactive.map(field.value, (picked) => picked === choice.value),
        onChange: field.change(choice.value),
        onFocus: UiState.set(previewed, choice.value),
        onBlur: [field.touch, UiState.set(previewed, null)],
        onKeydown: (event) => moved(event, choice),
      }),
    })),
  }
})
