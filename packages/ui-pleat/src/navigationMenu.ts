import { Style, When } from "@pleat/core"
import * as Shared from "./shared.ts"
import { tokens } from "./theme.ts"

export { trigger } from "./popover.ts"

export const list = Style.merge(
  Shared.list,
  Style.make({ display: "flex", flexWrap: "wrap", gap: "0.25rem" }),
)

export const item = Style.make({ position: "relative" })

export const panel = Style.mergeAll([
  Shared.list,
  Style.make({
    ...Shared.border,
    position: "absolute",
    zIndex: 1,
    insetInlineStart: 0,
    insetBlockStart: "calc(100% + 0.25rem)",
    minInlineSize: "12rem",
    padding: "0.25rem",
    backgroundColor: tokens.color.surface,
    boxShadow: tokens.shadow.overlay,
  }),
])

export const link = Style.make({
  display: "block",
  paddingBlock: "0.6rem",
  paddingInline: "0.75rem",
  borderRadius: Shared.inner,
  color: tokens.color.text,
  textDecoration: "none",
}).pipe(
  Style.when(When.hover, { backgroundColor: tokens.color.hover }),
  Style.when(When.focusVisible, { backgroundColor: tokens.color.hover }),
)
