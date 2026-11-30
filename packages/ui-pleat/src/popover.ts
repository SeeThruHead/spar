import { Style } from "@pleat/core"
import * as Button from "./button.ts"
import { tokens } from "./theme.ts"

export const trigger = Style.merge(Button.base, Button.quiet)

export const popup = Style.make({
  boxSizing: "border-box",
  padding: "0.75rem",
  overflow: "auto",
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: tokens.color.line,
  borderRadius: tokens.radius.control,
  boxShadow: tokens.shadow.overlay,
})
