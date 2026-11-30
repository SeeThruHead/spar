import { Style } from "@pleat/core"
import { tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export const head = Style.make({
  display: "flex",
  justifyContent: "space-between",
  gap: tokens.space.gap,
})

export const input = Style.make({
  inlineSize: "100%",
  minHeight: tall,
  margin: 0,
  accentColor: tokens.color.accent,
})
