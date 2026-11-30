import { Schema } from "effect"
import { Component, Overlay, Props } from "spar"

export const PopoverPanelView = Component.make(
  { label: Schema.String, place: Overlay.Placement, panel: Props.Handle, content: Props.Element },
  function PopoverPanelView({ label, place, panel, content }) {
    return (
      <div
        ref={panel}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        class="spar-popover"
        style={place}
      >
        {content}
      </div>
    )
  },
)

export const PopoverView = Component.make(
  {
    label: Schema.String,
    text: Schema.String,
    trigger: Props.Handle,
    open: Props.Reactive(Schema.Boolean),
    onToggle: Props.Action,
    panel: Props.Element,
  },
  function PopoverView({ label, text, trigger, open, onToggle, panel }) {
    return (
      <span class="spar-anchor">
        <button
          ref={trigger}
          type="button"
          class="spar-button spar-quiet"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={onToggle}
        >
          {text}
        </button>
        {panel}
      </span>
    )
  },
)
