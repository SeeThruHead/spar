import { Style } from "@pleat/core"
import * as Field from "./field.ts"

export { trigger as step } from "./popover.ts"

export const root = Style.make({ display: "flex", gap: "0.25rem", minInlineSize: 0 })

export const input = Style.merge(
  Field.input,
  Style.make({ flexGrow: 1, flexShrink: 1, flexBasis: "0%", inlineSize: 0, minInlineSize: 0 }),
)
