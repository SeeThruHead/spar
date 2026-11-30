import { Effect, pipe } from "effect"
import { Handle, Overlay, View } from "spar"
import type { Action } from "spar"
import { AlertDialogView } from "./AlertDialogView.tsx"

export const AlertDialog = pipe(
  Effect.fn("AlertDialog")(function* ({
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
  }, Effect.map(AlertDialogView)),
  View.portal,
)
