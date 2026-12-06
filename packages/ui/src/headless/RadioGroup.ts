import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive, UiState } from "spar"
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

export const manual = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly name: string
  readonly value: Held.Given<string> | null
  readonly choices: ReadonlyArray<Choice>
}) {
  const { id, choices } = options
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const previewed = yield* UiState.make("previewed", Schema.NullOr(Schema.String), null)
  const open = choices.filter((choice) => !isOff(choice))
  const handles = yield* Effect.forEach(choices, () => Handle.make)
  const target = yield* along
  const moved = (event: KeyboardEvent, choice: Choice): Action =>
    Option.match(target(event.key, open.indexOf(choice), open.length), {
      onNone: () => (event.key === "Enter" ? held.ask(choice.value, "key") : []),
      onSome: (next) => [
        Events.cancel(event),
        Option.toArray(Array.get(open, next)).map((to) => focusAt(handles, choices.indexOf(to))),
      ],
    })

  return {
    value: held.value,
    previewed: UiState.value(previewed),
    preview: (value: string | null): Action => UiState.set(previewed, value),
    choices: Array.zip(choices, handles).map(([choice, handle]) => ({
      ...choice,
      input: Part.make({
        ref: handle,
        id: `${id}-${choice.value}`,
        type: "radio",
        name: options.name,
        value: choice.value,
        disabled: isOff(choice),
        checked: Reactive.map(held.value, (picked) => picked === choice.value),
        onClick: held.ask(choice.value, "choose"),
        onFocus: UiState.set(previewed, choice.value),
        onBlur: UiState.set(previewed, null),
        onKeydown: (event) => moved(event, choice),
      }),
    })),
  }
})
