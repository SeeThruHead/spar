import { Effect, pipe } from "effect"
import type { Scope } from "effect"
import { Props, View } from "spar"
import type { Action, Element } from "spar"
import * as Headless from "./headless/Drawer.ts"

export { pulled } from "./headless/Drawer.ts"

export type Side = Headless.Side

export const Drawer = <R = never,>(
  frame: { readonly id: string; readonly title: string; readonly side: Side },
  content: Effect.Effect<Element, never, R | Scope.Scope>,
) =>
  pipe(
    Effect.fn("Drawer")(
      function* ({ onClose }: { readonly onClose: Action }) {
        const popup = yield* Headless.popup({
          id: frame.id,
          side: frame.side,
          onClose: () => onClose,
        })

        return { title: frame.title, popup, content: yield* content }
      },
      Effect.map(
        View.of((props) => (
          <div use={props.popup.backdrop} class="spar-backdrop spar-drawer-backdrop">
            <div use={[props.popup.part, props.popup.place]} class="spar-drawer">
              <div use={props.popup.grip} class="spar-drawer-grip">
                <h2 use={props.popup.title}>{props.title}</h2>
              </div>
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
