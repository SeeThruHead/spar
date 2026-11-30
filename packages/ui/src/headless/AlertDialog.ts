import { Effect } from "effect"
import { Handle, Overlay, Part } from "spar"
import type { Action } from "spar"

export { Dialog as AlertDialog, make } from "./Dialog.ts"

export const popup = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly onConfirm: Action
  readonly onCancel: Action
}) {
  const cancel = yield* Handle.make

  yield* Overlay.modal({ onDismiss: options.onCancel, initialFocus: cancel })

  return {
    part: Part.make({
      role: "alertdialog",
      "aria-modal": "true",
      "aria-labelledby": `${options.id}-title`,
      "aria-describedby": `${options.id}-text`,
      "data-state": "open",
    }),
    title: Part.make({ id: `${options.id}-title` }),
    text: Part.make({ id: `${options.id}-text` }),
    cancel: Part.make({ ref: cancel, type: "button", onClick: options.onCancel }),
    confirm: Part.make({ type: "button", onClick: options.onConfirm }),
  }
})
