import { Effect, Schema } from "effect"
import { Held, Overlay, Part, Props, Reactive } from "spar"
import type { Action } from "spar"
import { opened } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"

export const Opened = Schema.Struct({
  label: Schema.String,
  anchor: Props.Handle,
  onClose: Props.Callback(Held.Reason),
})

export type Opened = typeof Opened.Type

export const picker = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly label: string
    readonly text: Reactive.Reactive<string>
  },
) {
  const { held, anchor, state, onClose, onToggle } = yield* opened(options)

  return {
    label: options.label,
    text: options.text,
    open: held.value,
    anchor,
    onClose,
    trigger: Part.make({
      ref: anchor,
      type: "button",
      "aria-label": Reactive.map(options.text, (text) => `${options.label}: ${text}`),
      "aria-haspopup": "dialog",
      "aria-expanded": held.value,
      "data-state": state,
      onClick: onToggle,
    }),
  }
})

export const popup = Effect.fnUntraced(function* (opener: Opened) {
  const place = yield* Overlay.position(opener.anchor)

  yield* Overlay.dismissable({ onDismiss: opener.onClose, anchor: opener.anchor })

  return Part.make({
    role: "dialog",
    "aria-label": opener.label,
    "data-state": "open",
    style: place,
  })
})

export const choosing = <A>(
  held: Held.Held<A>,
  onClose: (reason: Held.Reason) => Action,
): Held.Given<A> => ({
  value: held.value,
  onAsk: (next, reason) => [held.ask(next, reason), onClose("choose")],
})
