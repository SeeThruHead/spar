import { Effect } from "effect"
import { Held, Part } from "spar"
import type { OpenOptions } from "./disclosure.ts"
import { suggesting } from "./suggesting.ts"

export { Suggesting as Autocomplete, option, popup } from "./suggesting.ts"

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly label: string
    readonly name: string
    readonly suggestions: ReadonlyArray<string>
    readonly value: Held.GivenText | null
  },
) {
  const typed = yield* Held.makeText("value", "", options.value)
  const { input, ...list } = yield* suggesting({
    label: options.label,
    choices: options.suggestions.map((value) => ({ value, label: value })),
    open: options.open,
    text: typed.text,
    startsAt: -1,
    onText: (next) => typed.ask(next, "type"),
    onChosen: (choice) => typed.ask(choice.label, "choose"),
    onNone: "close",
  })

  return { ...list, value: typed.value, input: Part.forInput({ ...input, name: options.name }) }
})
