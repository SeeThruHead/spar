import { Style } from "@pleat/core"
import * as Button from "./button.ts"
import { tokens } from "./theme.ts"

export { backdrop, close as cancel, popup, title } from "./dialog.ts"

export const actions = Style.make({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "flex-end",
  gap: tokens.space.gap,
})

export const confirm = Style.mergeAll([
  Button.base,
  Button.danger,
  Style.make({ marginBlockStart: "0.5rem", marginInlineEnd: "0.5rem" }),
])
