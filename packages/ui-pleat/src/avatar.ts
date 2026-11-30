import { Style } from "@pleat/core"
import { tokens } from "./theme.ts"

export const root = Style.make({
  display: "inline-grid",
  placeItems: "center",
  overflow: "hidden",
  inlineSize: "2.75rem",
  blockSize: "2.75rem",
  borderRadius: "50%",
  backgroundColor: tokens.color.accentSoft,
  color: tokens.color.bright,
  fontWeight: 600,
})

export const image = Style.make({ inlineSize: "100%", blockSize: "100%", objectFit: "cover" })
