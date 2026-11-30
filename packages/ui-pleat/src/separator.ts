import { Style, When } from "@pleat/core"
import { tokens } from "./theme.ts"

export const root = Style.make({ backgroundColor: tokens.color.line }).pipe(
  Style.when(When.aria("orientation", "horizontal"), { blockSize: "1px", marginBlock: "0.75rem" }),
  Style.when(When.aria("orientation", "vertical"), {
    inlineSize: "1px",
    alignSelf: "stretch",
    marginInline: "0.75rem",
  }),
)
