import { Schema } from "effect"
import { Props } from "spar"

export const Separator = Props.view({ isVertical: Schema.Boolean })(({ isVertical }) => (
  <div
    class="spar-separator"
    role="separator"
    aria-orientation={isVertical ? "vertical" : "horizontal"}
  />
))
