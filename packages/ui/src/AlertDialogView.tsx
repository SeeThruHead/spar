import { Handle } from "spar"
import type { Action } from "spar"

export const AlertDialogView = (props: {
  readonly id: string
  readonly title: string
  readonly text: string
  readonly confirm: string
  readonly cancel: string
  readonly cancelHandle: Handle.Handle
  readonly onConfirm: Action
  readonly onCancel: Action
}) => (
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
)
