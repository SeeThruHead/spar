import { Style, When } from "@pleat/core"
import * as Button from "./button.ts"
import * as Menu from "./menu.ts"
import { inner, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export const trigger = Style.mergeAll([
  Button.base,
  Button.quiet,
  Style.make({}).pipe(Style.when(When.after, { content: '" ▾"' })),
])

export const popup = Menu.popup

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
  Style.when(When.selected, { fontWeight: 600 }),
)
