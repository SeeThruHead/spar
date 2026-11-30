import { Schema } from "effect"
import { Component, Overlay } from "spar"

export const TooltipBubbleView = Component.make(
  { id: Schema.String, text: Schema.String, place: Overlay.Placement },
  function TooltipBubbleView({ id, text, place }) {
    return (
      <div id={id} role="tooltip" class="spar-tooltip" style={place}>
        {text}
      </div>
    )
  },
)
