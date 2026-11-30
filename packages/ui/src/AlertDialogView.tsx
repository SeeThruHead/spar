import { Schema } from "effect"
import { Component, Props } from "spar"

export const AlertDialogView = Component.make(
  {
    id: Schema.String,
    title: Schema.String,
    text: Schema.String,
    confirm: Schema.String,
    cancel: Schema.String,
    cancelHandle: Props.Handle,
    onConfirm: Props.Action,
    onCancel: Props.Action,
  },
  function AlertDialogView(props) {
    return (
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
  },
)
