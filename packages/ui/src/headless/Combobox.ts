import { Effect, Schema } from "effect"
import { Handle, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { Values, labelOf, pressedAfter, valuesOf } from "./Choice.ts"
import type { Choice, Chosen } from "./Choice.ts"
import type { OpenOptions } from "./disclosure.ts"
import { suggesting } from "./suggesting.ts"
import type { Matching } from "./suggesting.ts"

export { Suggesting as Combobox, group, groups, option, popup } from "./suggesting.ts"
export { fieldOf } from "./Listbox.ts"

type Options = OpenOptions &
  Matching & {
    readonly label: string
    readonly name: string
    readonly choices: ReadonlyArray<Choice>
  }

const clearing = (label: string, isEmpty: Reactive.Reactive<boolean>, onClear: Action) =>
  Part.make({
    type: "button",
    "aria-label": `Clear ${label}`,
    tabIndex: -1,
    hidden: isEmpty,
    onClick: onClear,
  })

export const make = Effect.fnUntraced(function* (
  options: Options & { readonly value: Held.Given<string> | null },
) {
  const chosen = yield* Held.make("value", Schema.String, "", options.value)
  const draft = yield* UiState.make("draft", Schema.NullOr(Schema.String), null)
  const text = yield* Held.drafted(
    draft,
    Reactive.map(chosen.value, (value) => labelOf(options.choices, value)),
  )
  const { input, ...list } = yield* suggesting({
    ...options,
    text,
    typed: Reactive.map(draft, (typed) => typed ?? ""),
    values: Reactive.map(chosen.value, valuesOf),
    several: false,
    startsAt: 0,
    onText: (typed) => UiState.set(draft, typed),
    onChosen: (choice) => [chosen.ask(choice.value, "choose"), UiState.set(draft, null)],
    onBack: [],
    onNone: "leave",
  })

  return {
    ...list,
    value: chosen.value,
    input: Part.forInput(input),
    field: Part.forInput({ type: "hidden", name: options.name, value: chosen.value }),
    clear: clearing(
      options.label,
      Reactive.map(text, (now) => now === ""),
      [chosen.ask("", "press"), UiState.set(draft, null), Handle.focus(list.anchor)],
    ),
  }
})

export const makeSeveral = Effect.fnUntraced(function* (
  options: Options & { readonly value: Chosen },
) {
  const chosen = yield* Held.make("value", Values, [], options.value)
  const text = yield* UiState.make("text", Schema.String, "")
  const without = (value: string) =>
    chosen.askWith((now) => now.filter((other) => other !== value), "press")
  const { input, ...list } = yield* suggesting({
    ...options,
    text,
    typed: text,
    values: chosen.value,
    several: true,
    startsAt: 0,
    onText: (typed) => UiState.set(text, typed),
    onChosen: ({ value }) => [
      chosen.askWith((now) => pressedAfter(now, value, true), "choose"),
      UiState.set(text, ""),
    ],
    onBack: chosen.askWith((now) => now.slice(0, -1), "key"),
    onNone: "leave",
  })

  return {
    ...list,
    value: chosen.value,
    input: Part.forInput(input),
    chipOf: (value: string) => labelOf(options.choices, value),
    remove: (value: string): Part.Part =>
      Part.make({
        type: "button",
        "aria-label": `Remove ${labelOf(options.choices, value)}`,
        onClick: [without(value), Handle.focus(list.anchor)],
      }),
    clear: clearing(
      options.label,
      Reactive.map(chosen.value, (now) => now.length === 0),
      [chosen.ask([], "press"), UiState.set(text, ""), Handle.focus(list.anchor)],
    ),
  }
})
