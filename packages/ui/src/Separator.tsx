import { Schema } from "effect"
import { Props } from "spar"
import * as Headless from "./headless/Separator.ts"

export const Separator = Props.view({ isVertical: Schema.Boolean })(({ isVertical }) => (
  <div use={Headless.part(isVertical)} class="spar-separator" />
))
