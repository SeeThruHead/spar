import { Schema } from "effect"
import { Props } from "spar"

export const ScrollArea = Props.view({
  label: Schema.String,
  maxHeight: Schema.String,
  content: Props.Element,
})(({ label, maxHeight, content }) => (
  <div
    class="spar-scroll"
    role="region"
    aria-label={label}
    tabIndex={0}
    style={{ maxBlockSize: maxHeight }}
  >
    {content}
  </div>
))
