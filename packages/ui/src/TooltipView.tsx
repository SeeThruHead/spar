import { Overlay } from "spar"

export const TooltipBubbleView = ({
  id,
  text,
  place,
}: {
  readonly id: string
  readonly text: string
  readonly place: Overlay.Placement
}) => (
  <div id={id} role="tooltip" class="spar-tooltip" style={place}>
    {text}
  </div>
)
