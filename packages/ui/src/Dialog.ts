import { Handle, Overlay, Props, View } from "spar"
import type { Action, Element } from "spar"
import { Effect, pipe } from "effect"
import type { Scope } from "effect"
import { DialogView } from "./DialogView.tsx"

export const Dialog = <R = never>(
  frame: { readonly id: string; readonly title: string },
  content: Effect.Effect<Element, never, R | Scope.Scope>,
) =>
  pipe(
    Effect.fn("Modal")(
      function* ({ onClose }: { readonly onClose: Action }) {
        const close = yield* Handle.make

        yield* Overlay.modal({ onDismiss: onClose, initialFocus: close })

        return { id: frame.id, title: frame.title, close, onClose, content: yield* content }
      },
      Effect.map(DialogView),
      Props.of({ onClose: Props.Action }),
    ),
    View.portal,
  )
