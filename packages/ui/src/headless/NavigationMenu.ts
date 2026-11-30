import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive } from "spar"
import type { Action } from "spar"
import { along, focusAt } from "../roving.ts"
import { stateOf } from "./disclosure.ts"

type Entry<Link> = { readonly id: string; readonly links: ReadonlyArray<Link> }

const upAndDown: ReadonlySet<string> = new Set(["ArrowUp", "ArrowDown"])

export const make = Effect.fnUntraced(function* <Link, A extends Entry<Link>>(options: {
  readonly label: string
  readonly entries: Array.NonEmptyReadonlyArray<A & Entry<Link>>
  readonly open: Held.Given<string> | null
}) {
  const held = yield* Held.make("open", Schema.String, "", options.open)
  const handles = yield* Effect.forEach(options.entries, () => Handle.make)
  const target = yield* along
  const go = (event: KeyboardEvent, index: number): Action =>
    Option.toArray(target(event.key, index, options.entries.length)).map((next) => [
      Events.cancel(event),
      held.ask("", "key"),
      focusAt(handles, next),
    ])
  const keyed = (event: KeyboardEvent, id: string, index: number): Action => {
    if (event.key === "ArrowDown") return [Events.cancel(event), held.ask(id, "key")]

    return upAndDown.has(event.key) ? [] : go(event, index)
  }
  const escaped = (event: KeyboardEvent, handle: Handle.Handle): Action =>
    event.key === "Escape"
      ? [
          held.ask("", "escape"),
          Effect.map(held.get, (now) => (now === "" ? Handle.focus(handle) : [])),
        ]
      : []

  yield* Events.onDocument(
    "pointerdown",
    Effect.map(held.get, (now) => (now === "" ? [] : held.ask("", "outside"))),
  )

  return {
    open: held.value,
    nav: Part.make({ "aria-label": options.label, onPointerdown: Events.stop([]) }),
    link: Part.make({ onClick: held.ask("", "choose") }),
    entries: Array.zip(options.entries, handles).map(([entry, handle], index) => {
      const isOpen = Reactive.map(held.value, (now) => now === entry.id)
      const state = Reactive.map(isOpen, stateOf)

      return {
        ...entry,
        item: Part.make({ onKeydown: (event) => escaped(event, handle) }),
        trigger: Part.make({
          ref: handle,
          type: "button",
          "aria-expanded": isOpen,
          "aria-controls": `${entry.id}-links`,
          "data-state": state,
          onClick: held.askWith((now) => (now === entry.id ? "" : entry.id), "press"),
          onKeydown: (event) => keyed(event, entry.id, index),
        }),
        panel: Part.make({
          id: `${entry.id}-links`,
          "data-state": state,
          hidden: Reactive.map(isOpen, (open) => !open),
        }),
      }
    }),
  }
})
