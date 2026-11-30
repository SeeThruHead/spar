import { Effect, Schema } from "effect"
import { Held, Part, UiState } from "spar"
import { labelOf } from "./Choice.ts"
import type { Choice } from "./Choice.ts"
import type { OpenOptions } from "./disclosure.ts"
import { suggesting } from "./suggesting.ts"

export { Suggesting as Combobox, option, popup } from "./suggesting.ts"

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
    readonly value: Held.Given<string> | null
  },
) {
  const chosen = yield* Held.make("value", Schema.String, "", options.value)
  const first = yield* chosen.get
  const text = yield* UiState.make("text", Schema.String, labelOf(options.choices, first))
  const { input, ...list } = yield* suggesting({
    label: options.label,
    choices: options.choices,
    open: options.open,
    text,
    startsAt: 0,
    onText: (typed) => UiState.set(text, typed),
    onChosen: (choice) => [
      chosen.ask(choice.value, "choose"),
      Effect.map(chosen.get, (value) => UiState.set(text, labelOf(options.choices, value))),
    ],
    onNone: "leave",
  })

  return {
    ...list,
    value: chosen.value,
    input: Part.forInput(input),
    field: Part.forInput({ type: "hidden", name: options.name, value: chosen.value }),
  }
})
