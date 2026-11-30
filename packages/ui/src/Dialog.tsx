import { Events, Handle, Overlay, Props, View } from "spar"
import type { Action, Element } from "spar"
import { Effect, pipe } from "effect"
import type { Scope } from "effect"

export const Dialog = <R = never,>(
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
      Effect.map(
        View.of((props) => (
          <div class="spar-backdrop" onClick={props.onClose}>
            <div
              class="spar-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${props.id}-title`}
              onClick={Events.stop([])}
            >
              <h2 id={`${props.id}-title`}>{props.title}</h2>
              {props.content}
              <button
                ref={props.close}
                type="button"
                class="spar-button spar-quiet"
                onClick={props.onClose}
              >
                Close
              </button>
            </div>
          </div>
        )),
      ),
      Props.of({ onClose: Props.Action }),
    ),
    View.portal,
  )
