import { Style, When } from "@pleat/core"
import { border, chosen, font, ring, small, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export const base = Style.make({
  ...border,
  ...font,
  fontWeight: 600,
  fontSize: small,
  minHeight: tall,
  paddingBlock: 0,
  paddingInline: "1.125rem",
  backgroundColor: tokens.color.surface,
  color: tokens.color.bright,
  cursor: "pointer",
}).pipe(
  Style.when(When.hover, { backgroundColor: tokens.color.hover }),
  Style.when(When.active, { transform: "translateY(1px)" }),
  ring,
  Style.when(When.disabled, {
    opacity: 0.55,
    cursor: "not-allowed",
    transform: "none",
  }),
)

export const primary = Style.make(chosen).pipe(
  Style.when(When.hover, {
    backgroundColor: tokens.color.accentHover,
    borderColor: tokens.color.accentHover,
  }),
)

export const quiet = Style.make({ backgroundColor: "transparent" })

export const danger = Style.make({
  borderColor: tokens.color.danger,
  color: tokens.color.danger,
})
