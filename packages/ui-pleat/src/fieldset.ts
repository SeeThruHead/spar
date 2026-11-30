import { Style } from "@pleat/core"
import { border } from "./shared.ts"

export const root = Style.make({
  ...border,
  minInlineSize: 0,
  margin: 0,
  paddingBlock: "0.5rem",
  paddingInline: "1rem",
})

export const legend = Style.make({ paddingInline: "0.25rem", fontWeight: 600 })
