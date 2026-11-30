import { Effect, pipe } from "effect"
import type { Scope } from "effect"
import { Props, View } from "spar"
import type { Action, Element } from "spar"
import * as Headless from "./headless/Dialog.ts"

export const Dialog = <R = never,>(
  frame: { readonly id: string; readonly title: string },
  content: Effect.Effect<Element, never, R | Scope.Scope>,
) =>
  pipe(
    Effect.fn("Modal")(
      function* ({ onClose }: { readonly onClose: Action }) {
        const popup = yield* Headless.popup({ id: frame.id, onClose: () => onClose })

        return { title: frame.title, popup, content: yield* content }
      },
      Effect.map(
        View.of((props) => (
          <div use={props.popup.backdrop} class="spar-backdrop">
            <div use={props.popup.part} class="spar-dialog">
              <h2 use={props.popup.title}>{props.title}</h2>
              {props.content}
              <button use={props.popup.close} class="spar-button spar-quiet">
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
