import { Schema, pipe } from "effect"
import { Component, Handle, Overlay, Props, View } from "spar"
import { AlertDialogView } from "./AlertDialogView.tsx"

export const AlertDialog = pipe(
  Component.make(
    {
      id: Schema.String,
      title: Schema.String,
      text: Schema.String,
      confirm: Schema.String,
      cancel: Schema.String,
      onConfirm: Props.Action,
      onCancel: Props.Action,
    },
    function* AlertDialog({ onCancel }) {
      const cancelHandle = yield* Handle.make

      yield* Overlay.modal({ onDismiss: onCancel, initialFocus: cancelHandle })

      return { cancelHandle }
    },
    AlertDialogView,
  ),
  View.portal,
)
