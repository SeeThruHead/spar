import { Effect, Schema } from "effect"
import { Events, Handle, Held, Overlay, Part, Props } from "spar"
import type { Action } from "spar"
import { opened } from "./disclosure.ts"
import type { Name, OpenOptions } from "./disclosure.ts"

export const Dialog = Schema.Struct({
  open: Props.Reactive(Schema.Boolean),
  trigger: Part.Part,
  onClose: Props.Callback(Held.Reason),
})

export type Dialog = typeof Dialog.Type

export const make = Effect.fnUntraced(function* (options: OpenOptions) {
  const { held, anchor, state, onClose, onToggle } = yield* opened(options)

  return {
    open: held.value,
    trigger: Part.make({
      ref: anchor,
      type: "button",
      "aria-haspopup": "dialog",
      "aria-expanded": held.value,
      "data-state": state,
      onClick: onToggle,
    }),
    onClose,
  }
})

export const popup = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly onClose: (reason: Held.Reason) => Action
  readonly initialFocus?: Handle.Handle
}) {
  const close = yield* Handle.make

  yield* Overlay.modal({ onDismiss: options.onClose, initialFocus: options.initialFocus ?? close })

  return {
    backdrop: Part.make({ "data-state": "open", onClick: options.onClose("outside") }),
    part: Part.make({
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": `${options.id}-title`,
      "data-state": "open",
      onClick: Events.stop([]),
    }),
    title: Part.make({ id: `${options.id}-title` }),
    close: Part.make({ ref: close, type: "button", onClick: options.onClose("press") }),
  }
})

const namedBy = (id: string, label: Name | undefined) =>
  label === undefined ? { "aria-labelledby": `${id}-title` } : { "aria-label": label }

export const panel = (options: {
  readonly id: string
  readonly label?: Name
  readonly onClose: (reason: Held.Reason) => Action
}) => ({
  part: Part.make({ role: "dialog", ...namedBy(options.id, options.label), "data-state": "open" }),
  title: Part.make({ id: `${options.id}-title` }),
  close: Part.make({ type: "button", onClick: options.onClose("press") }),
})
