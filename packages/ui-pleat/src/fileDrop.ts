import { Style, When } from "@pleat/core"
import { tokens } from "./theme.ts"

export const zone = Style.make({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  overflowWrap: "anywhere",
  gap: "0.25rem",
  padding: "1.25rem",
  borderWidth: "2px",
  borderStyle: "dashed",
  borderColor: tokens.color.line,
  borderRadius: tokens.radius.control,
  backgroundColor: tokens.color.raised,
  cursor: "pointer",
}).pipe(
  Style.when(When.focusWithin, {
    outline: "2px solid",
    outlineColor: tokens.color.focus,
    outlineOffset: "2px",
  }),
  Style.when(When.data("over"), {
    borderColor: tokens.color.accent,
    backgroundColor: tokens.color.accentSoft,
  }),
)

export const input = Style.make({
  minHeight: 0,
  padding: 0,
  borderWidth: 0,
  backgroundColor: "transparent",
  inlineSize: "100%",
  minInlineSize: 0,
})
