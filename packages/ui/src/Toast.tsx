import { Effect } from "effect"
import { View } from "spar"
import * as Headless from "./headless/Toast.ts"

export { Toasts } from "./headless/Toast.ts"

export type Toast = Headless.Toast

export const Viewport = Effect.fn("Viewport")(
  function* () {
    return yield* Headless.make
  },
  Effect.map(
    View.of(({ showing, viewport, dismiss }) => (
      <div use={viewport}>
        <ol class="spar-toasts">
          {showing.map((toast) => (
            <li key={toast.id} class="spar-toast" data-tone={toast.tone}>
              <span>{toast.message}</span>
              <button use={dismiss(toast.id)} class="spar-button spar-quiet">
                Dismiss
              </button>
            </li>
          ))}
        </ol>
      </div>
    )),
  ),
)
