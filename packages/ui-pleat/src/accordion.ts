import { Style } from "@pleat/core"
import { tokens } from "./theme.ts"

export { unfolding as header } from "./shared.ts"

export const section = Style.make({
  borderBlockEndWidth: "1px",
  borderBlockEndStyle: "solid",
  borderBlockEndColor: tokens.color.line,
})

export const heading = Style.make({ margin: 0 })

export const region = Style.make({
  paddingBlockStart: 0,
  paddingBlockEnd: "1rem",
  paddingInline: "0.25rem",
})
