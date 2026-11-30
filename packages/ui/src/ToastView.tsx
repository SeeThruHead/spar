import { Schema } from "effect"
import { Component, Props } from "spar"

export const ToastView = Component.make(
  {
    message: Props.Reactive(Schema.String),
    tone: Props.Reactive(Schema.String),
    onDismiss: Props.Action,
  },
  function ToastView({ message, tone, onDismiss }) {
    return (
      <li class="spar-toast" data-tone={tone}>
        <span>{message}</span>
        <button type="button" class="spar-button spar-quiet" onClick={onDismiss}>
          Dismiss
        </button>
      </li>
    )
  },
)

export const ToastsView = Component.make(
  { toasts: Props.Element },
  function ToastsView({ toasts }) {
    return (
      <div role="status" aria-live="polite" aria-label="Notifications">
        <ol class="spar-toasts">{toasts}</ol>
      </div>
    )
  },
)
