import { Style, When } from "@pleat/core"
import * as Shared from "./shared.ts"
import { tokens } from "./theme.ts"

export const list = Style.merge(
  Shared.list,
  Style.make({
    position: "fixed",
    insetBlockEnd: "1rem",
    insetInline: "1rem",
    display: "grid",
    gap: tokens.space.gap,
    justifyItems: "end",
    pointerEvents: "none",
  }),
)

export const toast = Style.make({
  ...Shared.border,
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  gap: "1rem",
  paddingBlock: "0.5rem",
  paddingInlineStart: "1rem",
  paddingInlineEnd: "0.5rem",
  fontSize: Shared.small,
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  boxShadow: tokens.shadow.overlay,
  pointerEvents: "auto",
}).pipe(Style.when(When.data("tone", "problem"), { borderColor: tokens.color.problem }))

export { trigger as dismiss } from "./popover.ts"
