import { Effect, pipe, Schema } from "effect"
import { Handle, Overlay, Props, View } from "spar"
import type { Action } from "spar"
import { AlertDialogView } from "./AlertDialogView.tsx"

export const AlertDialog = pipe(
  Effect.fn("AlertDialog")(
    function* ({
      onCancel,
      id,
      title,
      text,
      confirm,
      cancel,
      onConfirm,
    }: {
      readonly id: string
      readonly title: string
      readonly text: string
      readonly confirm: string
      readonly cancel: string
      readonly onConfirm: Action
      readonly onCancel: Action
    }) {
      const cancelHandle = yield* Handle.make

      yield* Overlay.modal({ onDismiss: onCancel, initialFocus: cancelHandle })

      return { id, title, text, confirm, cancel, onConfirm, onCancel, cancelHandle }
    },
    Effect.map(AlertDialogView),
    Props.of({
      id: Schema.String,
      title: Schema.String,
      text: Schema.String,
      confirm: Schema.String,
      cancel: Schema.String,
      onConfirm: Props.Action,
      onCancel: Props.Action,
    }),
  ),
  View.portal,
)
