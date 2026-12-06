import { Effect, Schema } from "effect"
import { Handle, Held, Reactive } from "spar"
import type { Action } from "spar"

export const State = Schema.Literals(["open", "closed"])

export type State = typeof State.Type

export const stateOf = (open: boolean): State => (open ? "open" : "closed")

export type OpenOptions = { readonly open: Held.Given<boolean> | null }

export type Name = string | Reactive.Reactive<string>

const closing =
  (held: Held.Held<boolean>, focus: Handle.Handle) =>
  (reason: Held.Reason): Action => [
    held.ask(false, reason),
    Effect.map(held.get, (open) => (open ? [] : Handle.focus(focus))),
  ]

export const opened = Effect.fnUntraced(function* (options: OpenOptions) {
  const held = yield* Held.make("open", Schema.Boolean, false, options.open)
  const anchor = yield* Handle.make

  return {
    held,
    anchor,
    state: Reactive.map(held.value, stateOf),
    onClose: closing(held, anchor),
    onToggle: held.askWith((open) => !open, "press"),
  }
})
