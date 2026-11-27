import { Effect, pipe } from "effect"
import type { Scope } from "effect"
import { Component, Handle, Overlay, Props, View } from "spar"
import type { Element } from "spar"
import { DialogView } from "./DialogView.tsx"

export const Dialog = <R = never>(
  frame: { readonly id: string; readonly title: string },
  content: Effect.Effect<Element, never, R | Scope.Scope>,
) =>
  pipe(
    Component.make(
      { onClose: Props.Action },
      function* Modal({ onClose }) {
        const close = yield* Handle.make

        yield* Overlay.modal({ onDismiss: onClose, initialFocus: close })

        return { id: frame.id, title: frame.title, close, onClose, content: yield* content }
      },
      DialogView,
    ),
    View.portal,
  )
