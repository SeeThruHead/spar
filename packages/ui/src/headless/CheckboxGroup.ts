import { Effect } from "effect"
import { Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { Values, pressedAfter } from "./Choice.ts"
import type { Choice, Chosen } from "./Choice.ts"

export const isSome = (value: Values, all: Values): boolean =>
  value.length > 0 && value.length < all.length

export const allAfter = (value: Values, all: Values, kept: Values): Values => {
  if (value.length === 0) return isSome(kept, all) ? kept : all

  return value.length === all.length ? [] : all
}

export const make = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly choices: ReadonlyArray<Choice>
  readonly value: Chosen
}) {
  const held = yield* Held.make("value", Values, [], options.value)
  const kept = yield* UiState.make("kept", Values, [])
  const values = options.choices.map(({ value }) => value)
  const onAll = Effect.map(Effect.all([held.get, kept.get]), ([now, before]): Action => [
    isSome(now, values) ? UiState.set(kept, now) : [],
    held.ask(allAfter(now, values, before), "press"),
  ])

  return {
    value: held.value,
    group: Part.make({ role: "group", "aria-labelledby": `${options.id}-label` }),
    label: Part.make({ id: `${options.id}-label` }),
    allLabelled: Part.make({ for: `${options.id}-all` }),
    all: Part.make({
      id: `${options.id}-all`,
      type: "checkbox",
      "aria-controls": values.map((value) => `${options.id}-${value}`).join(" "),
      checked: Reactive.map(held.value, (now) => now.length === values.length),
      indeterminate: Reactive.map(held.value, (now) => isSome(now, values)),
      onChange: onAll,
    }),
    choices: options.choices.map((choice) => ({
      ...choice,
      labelled: Part.make({ for: `${options.id}-${choice.value}` }),
      input: Part.make({
        id: `${options.id}-${choice.value}`,
        type: "checkbox",
        name: options.id,
        value: choice.value,
        checked: Reactive.map(held.value, (now) => now.includes(choice.value)),
        onChange: held.askWith((now) => pressedAfter(now, choice.value, true), "press"),
      }),
    })),
  }
})
