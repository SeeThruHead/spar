import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/ScrollArea.ts"

export const ScrollArea = Props.view({
  label: Schema.String,
  maxHeight: Schema.String,
  content: Props.Element,
})(({ label, maxHeight, content }) => (
  <div use={Headless.part(label)} class="spar-scroll" style={{ maxBlockSize: maxHeight }}>
    {content}
  </div>
))
