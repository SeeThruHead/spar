import { Style } from "@pleat/core"
import * as Shared from "./shared.ts"
import { tokens } from "./theme.ts"

export const region = Style.make({ ...Shared.border, overflowY: "auto" }).pipe(Shared.ring)

export const list = Shared.list

export const row = Style.make({
  boxSizing: "border-box",
  overflow: "hidden",
  display: "flex",
  alignItems: "center",
  paddingInline: "0.75rem",
  borderBlockEndWidth: "1px",
  borderBlockEndStyle: "solid",
  borderBlockEndColor: tokens.color.line,
})
