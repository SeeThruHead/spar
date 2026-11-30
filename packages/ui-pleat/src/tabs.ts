import { Style, When } from "@pleat/core"
import { bare, ring, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export const list = Style.make({
  display: "flex",
  gap: "0.25rem",
  borderBlockEndWidth: "1px",
  borderBlockEndStyle: "solid",
  borderBlockEndColor: tokens.color.line,
  overflowX: "auto",
})

export const tab = Style.merge(
  bare,
  Style.make({
    minHeight: tall,
    paddingBlock: 0,
    paddingInline: "1rem",
    borderBlockEndWidth: "3px",
    borderBlockEndStyle: "solid",
    borderBlockEndColor: "transparent",
    color: tokens.color.muted,
  }).pipe(
    Style.when(When.selected, {
      color: tokens.color.text,
      borderBlockEndColor: tokens.color.accent,
    }),
    ring,
  ),
)

export const panel = Style.make({ paddingBlock: "1rem" })
