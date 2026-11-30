import { Style } from "@pleat/core"
import { inner, small } from "./shared.ts"
import { tokens } from "./theme.ts"

export const popup = Style.make({
  boxSizing: "border-box",
  paddingBlock: "0.25rem",
  paddingInline: "0.5rem",
  pointerEvents: "none",
  fontSize: small,
  backgroundColor: tokens.color.text,
  color: tokens.color.surface,
  borderRadius: inner,
})
