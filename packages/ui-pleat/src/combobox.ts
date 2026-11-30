import { Style } from "@pleat/core"
import { bare, border, control, inner, nearRing, ring, small } from "./shared.ts"
import { tokens } from "./theme.ts"

export { group, label, option, optionOfSeveral, popup } from "./listbox.ts"

export const input = Style.merge(control, Style.make({}).pipe(ring))

export const clear = Style.merge(
  bare,
  Style.make({
    minInlineSize: "1.75rem",
    minBlockSize: "1.75rem",
    padding: 0,
    borderRadius: inner,
    color: tokens.color.muted,
  }).pipe(nearRing),
)

export const remove = clear

export const status = Style.make({ color: tokens.color.muted, fontSize: small })

export const chips = Style.make({
  display: "inline-flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "0.25rem",
  maxInlineSize: "100%",
})

export const chip = Style.make({
  ...border,
  display: "inline-flex",
  alignItems: "center",
  gap: "0.25rem",
  paddingInlineStart: "0.5rem",
  backgroundColor: tokens.color.raised,
  fontSize: small,
})
