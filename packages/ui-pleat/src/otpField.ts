import { Style } from "@pleat/core"
import { border } from "./shared.ts"
import { tokens } from "./theme.ts"

export const root = Style.make({ position: "relative", justifySelf: "start" })

export const input = Style.make({
  position: "absolute",
  inset: 0,
  boxSizing: "border-box",
  inlineSize: "100%",
  borderColor: "transparent",
  backgroundColor: "transparent",
  color: "transparent",
  caretColor: "transparent",
  outline: "none",
})

export const slots = Style.make({ display: "flex", flexWrap: "wrap", gap: "0.375rem" })

export const slot = Style.make({
  ...border,
  display: "grid",
  placeItems: "center",
  inlineSize: "2.5rem",
  blockSize: "2.75rem",
  backgroundColor: tokens.color.surface,
  fontSize: "1.125rem",
})

export const here = Style.make({
  outline: "2px solid",
  outlineColor: tokens.color.focus,
  outlineOffset: "1px",
})
