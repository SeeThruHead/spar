import { Effect } from "effect"
import { Held, Part, Reactive } from "spar"
import type { OpenOptions } from "./disclosure.ts"
import { suggesting } from "./suggesting.ts"
import type { Matching } from "./suggesting.ts"

export { Suggesting as Autocomplete, group, groups, option, popup } from "./suggesting.ts"

export const make = Effect.fnUntraced(function* (
  options: OpenOptions &
    Matching & {
      readonly label: string
      readonly name: string
      readonly suggestions: ReadonlyArray<string>
      readonly value: Held.GivenText | null
    },
) {
  const typed = yield* Held.makeText("value", "", options.value)
  const { input, ...list } = yield* suggesting({
    ...options,
    choices: options.suggestions.map((value) => ({ value, label: value })),
    text: typed.text,
    typed: typed.text,
    values: Reactive.succeed([]),
    several: false,
    onBack: [],
    startsAt: -1,
    onText: (next) => typed.ask(next, "type"),
    onChosen: (choice) => typed.ask(choice.label, "choose"),
    onNone: "close",
  })

  return { ...list, value: typed.value, input: Part.forInput({ ...input, name: options.name }) }
})
