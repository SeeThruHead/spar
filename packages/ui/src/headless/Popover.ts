import { Effect, Schema } from "effect"
import { Handle, Held, Overlay, Part, Props } from "spar"
import { opened } from "./disclosure.ts"
import type { Name, OpenOptions } from "./disclosure.ts"

export const Popover = Schema.Struct({
  open: Props.Reactive(Schema.Boolean),
  anchor: Props.Handle,
  trigger: Part.Part,
  onClose: Props.Callback(Held.Reason),
})

export type Popover = typeof Popover.Type

export const make = Effect.fnUntraced(function* (options: OpenOptions) {
  const { held, anchor, state, onClose, onToggle } = yield* opened(options)

  return {
    open: held.value,
    anchor,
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

export const popup = Effect.fnUntraced(function* (
  popover: Popover,
  options: { readonly label: Name },
) {
  const panel = yield* Handle.make
  const place = yield* Overlay.position(popover.anchor)

  yield* Overlay.dismissable({ onDismiss: popover.onClose, anchor: popover.anchor })
  yield* Overlay.initialFocus(panel)

  return Part.make({
    ref: panel,
    role: "dialog",
    "aria-label": options.label,
    "data-state": "open",
    tabIndex: -1,
    style: place,
  })
})
