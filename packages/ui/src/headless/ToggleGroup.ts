import { Array, Effect } from "effect"
import { Held, Part, Reactive } from "spar"
import { Values, pressedAfter } from "./Choice.ts"
import type { Choice, Chosen } from "./Choice.ts"
import { rover } from "./rover.ts"

export const make = Effect.fnUntraced(function* (options: {
  readonly label: string
  readonly several: boolean
  readonly choices: Array.NonEmptyReadonlyArray<Choice>
  readonly value: Chosen
}) {
  const held = yield* Held.make("value", Values, [], options.value)
  const stops = yield* rover(Array.map(options.choices, ({ value }) => value))

  return {
    value: held.value,
    group: Part.make({ role: "group", "aria-label": options.label }),
    choices: Array.zip(options.choices, stops).map(([choice, stop]) => ({
      ...choice,
      part: Part.make({
        ...stop,
        type: "button",
        "aria-pressed": Reactive.map(held.value, (pressed) => pressed.includes(choice.value)),
        onClick: held.askWith(
          (pressed) => pressedAfter(pressed, choice.value, options.several),
          "press",
        ),
      }),
    })),
  }
})
