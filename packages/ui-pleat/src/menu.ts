import { Style, When } from "@pleat/core"
import { bare, inner, list, ring, surface, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export { trigger } from "./popover.ts"

export const popup = Style.mergeAll([
  list,
  surface,
  Style.make({ padding: "0.25rem", maxInlineSize: "calc(100vw - 1rem)" }),
])

export const item = Style.merge(
  bare,
  Style.make({
    boxSizing: "border-box",
    display: "block",
    inlineSize: "100%",
    minHeight: tall,
    paddingBlock: 0,
    paddingInline: "0.75rem",
    textAlign: "start",
    borderRadius: inner,
    color: "inherit",
  }).pipe(
    Style.when(When.hover, { backgroundColor: tokens.color.hover }),
    Style.when(When.focus, { backgroundColor: tokens.color.hover }),
    ring,
    Style.when(When.disabled, { color: tokens.color.muted, cursor: "default" }),
  ),
)

const ticked = (content: string) =>
  Style.make({}).pipe(
    Style.when(When.before, { content: '""', display: "inline-block", inlineSize: "1.25rem" }),
    Style.when(When.all(When.checked, When.before), { content }),
  )

export const check = Style.merge(item, ticked('"✓"'))

export const radio = Style.merge(item, ticked('"•"'))

export const link = Style.merge(
  item,
  Style.make({ display: "flex", alignItems: "center", textDecoration: "none" }),
)

export const submenu = Style.merge(
  item,
  Style.make({}).pipe(Style.when(When.after, { content: '"›"', float: "inline-end" })),
)

export const label = Style.make({
  display: "block",
  paddingBlockStart: "0.5rem",
  paddingBlockEnd: "0.25rem",
  paddingInline: "0.75rem",
  fontSize: "0.8125rem",
  color: tokens.color.muted,
})

export const group = list

export const separator = Style.make({
  blockSize: "1px",
  marginBlock: "0.25rem",
  backgroundColor: tokens.color.line,
})
