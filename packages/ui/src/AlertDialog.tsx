import { Effect, pipe, Schema } from "effect"
import { Props, View } from "spar"
import type { Action } from "spar"
import * as Headless from "./headless/AlertDialog.ts"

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
      return { ...props, popup: yield* Headless.popup(props) }
    },
    Effect.map(
      View.of((props) => (
        <div class="spar-backdrop">
          <div use={props.popup.part} class="spar-dialog">
            <h2 use={props.popup.title}>{props.title}</h2>
            <p use={props.popup.text}>{props.text}</p>
            <div class="spar-dialog-actions">
              <button use={props.popup.cancel} class="spar-button spar-quiet">
                {props.cancel}
              </button>
              <button use={props.popup.confirm} class="spar-button spar-danger">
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
