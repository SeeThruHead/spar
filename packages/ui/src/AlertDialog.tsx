import { Effect, pipe, Schema } from "effect"
import { Handle, Overlay, Props, View } from "spar"
import type { Action } from "spar"

export const AlertDialog = pipe(
  Effect.fn("AlertDialog")(
    function* (props: {
      readonly id: string
      readonly title: string
      readonly text: string
      readonly confirm: string
      readonly cancel: string
      readonly onConfirm: Action
      readonly onCancel: Action
    }) {
      const cancelHandle = yield* Handle.make

      yield* Overlay.modal({ onDismiss: props.onCancel, initialFocus: cancelHandle })

      return { ...props, cancelHandle }
    },
    Effect.map(
      View.of((props) => (
        <div class="spar-backdrop">
          <div
            class="spar-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`${props.id}-title`}
            aria-describedby={`${props.id}-text`}
          >
            <h2 id={`${props.id}-title`}>{props.title}</h2>
            <p id={`${props.id}-text`}>{props.text}</p>
            <div class="spar-dialog-actions">
              <button
                ref={props.cancelHandle}
                type="button"
                class="spar-button spar-quiet"
                onClick={props.onCancel}
              >
                {props.cancel}
              </button>
              <button type="button" class="spar-button spar-danger" onClick={props.onConfirm}>
                {props.confirm}
              </button>
            </div>
          </div>
        </div>
      )),
    ),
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
