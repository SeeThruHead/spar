import { Style, When } from "@pleat/core"
import { border, chosen, font, ring, small, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export const root = Style.make({
  ...border,
  ...font,
  fontWeight: 600,
  fontSize: small,
  minHeight: tall,
  paddingBlock: 0,
  paddingInline: "1rem",
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  cursor: "pointer",
}).pipe(Style.when(When.pressed, chosen), ring)
