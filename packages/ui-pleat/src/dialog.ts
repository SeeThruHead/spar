import { Style } from "@pleat/core"
import * as Button from "./button.ts"
import { outer } from "./shared.ts"
import { tokens } from "./theme.ts"

export { trigger } from "./popover.ts"

export const backdrop = Style.make({
  position: "fixed",
  inset: 0,
  display: "grid",
  placeItems: "center",
  padding: "1rem",
  backgroundColor: "rgb(0 0 0 / 45%)",
})

export const popup = Style.make({
  boxSizing: "border-box",
  inlineSize: "min(32rem, 100%)",
  maxBlockSize: "calc(100dvh - 2rem)",
  overflow: "auto",
  padding: "1.25rem",
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  borderRadius: outer,
  boxShadow: tokens.shadow.overlay,
})

export const title = Style.make({ marginBlockStart: 0 })

export const close = Style.mergeAll([
  Button.base,
  Button.quiet,
  Style.make({ marginBlockStart: "0.5rem", marginInlineEnd: "0.5rem" }),
])
