import { Array, Effect, Option } from "effect"
import { Events, Handle, Held, Part, Reactive } from "spar"
import type { Action } from "spar"
import { focusAt, target } from "../roving.ts"
import { Values, pressedAfter } from "./Choice.ts"
import type { Chosen } from "./Choice.ts"
import { stateOf } from "./disclosure.ts"

type Named = { readonly id: string }

const alongTheHeaders: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp", "Home", "End"])

export const make = Effect.fnUntraced(function* <Section extends Named>(options: {
  readonly sections: Array.NonEmptyReadonlyArray<Section>
  readonly several: boolean
  readonly open: Chosen
}) {
  const held = yield* Held.make("open", Values, [], options.open)
  const handles = yield* Effect.forEach(options.sections, () => Handle.make)
  const move = (event: KeyboardEvent, index: number): Action => {
    if (!alongTheHeaders.has(event.key)) return []

    return Option.toArray(target(event.key, index, options.sections.length)).map((next) => [
      Events.cancel(event),
      focusAt(handles, next),
    ])
  }

  return {
    open: held.value,
    sections: Array.zip(options.sections, handles).map(([section, handle], index) => {
      const isOpen = Reactive.map(held.value, (open) => open.includes(section.id))
      const state = Reactive.map(isOpen, stateOf)

      return {
        ...section,
        header: Part.make({
          ref: handle,
          type: "button",
          id: `${section.id}-header`,
          "aria-expanded": isOpen,
          "aria-controls": `${section.id}-section`,
          "data-state": state,
          onClick: held.askWith((open) => pressedAfter(open, section.id, options.several), "press"),
          onKeydown: (event) => move(event, index),
        }),
        region: Part.make({
          role: "region",
          id: `${section.id}-section`,
          "aria-labelledby": `${section.id}-header`,
          "data-state": state,
          hidden: Reactive.map(isOpen, (open) => !open),
        }),
      }
    }),
  }
})
