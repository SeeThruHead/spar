import { Style, When } from "@pleat/core"
import { tokens } from "./theme.ts"

const ring = {
  outline: "2px solid",
  outlineColor: tokens.color.focus,
  outlineOffset: "2px",
} as const

export const base = Style.make({
  fontFamily: "inherit",
  fontWeight: 600,
  fontSize: "0.875rem",
  minHeight: "2.75rem",
  paddingBlock: 0,
  paddingInline: "1.125rem",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: tokens.color.line,
  borderRadius: tokens.radius.control,
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  cursor: "pointer",
}).pipe(
  Style.when(When.hover, { backgroundColor: tokens.color.hover }),
  Style.when(When.focusVisible, ring),
  Style.when(When.disabled, { opacity: 0.6, cursor: "default" }),
)

export const primary = Style.make({
  backgroundColor: tokens.color.accent,
  borderColor: tokens.color.accent,
  color: tokens.color.onAccent,
}).pipe(Style.when(When.hover, { backgroundColor: tokens.color.accentHover }))

export const quiet = Style.make({ backgroundColor: tokens.color.surface })

export const danger = Style.make({ color: tokens.color.danger })
