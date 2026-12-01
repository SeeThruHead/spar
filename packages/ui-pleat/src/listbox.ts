import { Style, When } from "@pleat/core"
import * as Button from "./button.ts"
import { inner, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export const trigger = Style.mergeAll([
  Button.base,
  Button.quiet,
  Style.make({}).pipe(Style.when(When.after, { content: '" ▾"' })),
])

export { group, label, popup } from "./menu.ts"

export const option = Style.make({
  display: "flex",
  alignItems: "center",
  minHeight: tall,
  paddingBlock: 0,
  paddingInline: "0.75rem",
  borderRadius: inner,
  cursor: "pointer",
}).pipe(
  Style.when(When.hover, { backgroundColor: tokens.color.raised }),
  Style.when(When.focus, { backgroundColor: tokens.color.raised }),
  Style.when(When.data("highlighted"), { backgroundColor: tokens.color.raised }),
  Style.when(When.selected, { fontWeight: 600 }),
  Style.when(When.aria("disabled", "true"), { color: tokens.color.muted, cursor: "default" }),
)

export const optionOfSeveral = Style.make({}).pipe(
  Style.when(When.before, { content: '""', display: "inline-block", inlineSize: "1.25rem" }),
  Style.when(When.all(When.selected, When.before), { content: '"✓"' }),
  (tick) => Style.merge(option, tick),
)
