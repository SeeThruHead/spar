import { Effect, Schema } from "effect"
import { Held, Part, Reactive } from "spar"
import { stateOf } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & { readonly id: string; readonly startsOpen: boolean },
) {
  const held = yield* Held.make("open", Schema.Boolean, options.startsOpen, options.open)
  const state = Reactive.map(held.value, stateOf)

  return {
    open: held.value,
    trigger: Part.make({
      type: "button",
      "aria-expanded": held.value,
      "aria-controls": `${options.id}-content`,
      "data-state": state,
      onClick: held.askWith((open) => !open, "press"),
    }),
    content: Part.make({
      id: `${options.id}-content`,
      "data-state": state,
      hidden: Reactive.map(held.value, (open) => !open),
    }),
  }
})
