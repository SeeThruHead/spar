import { Style, When } from "@pleat/core"
import * as Shared from "./shared.ts"
import { tokens } from "./theme.ts"

export const list = Style.merge(
  Shared.list,
  Style.make({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.25rem" }),
)

export const crumb = Style.make({}).pipe(
  Style.when(When.all(When.not(When.lastChild), When.after), {
    content: '"/"',
    marginInline: "0.375rem",
    color: tokens.color.muted,
  }),
)

export const link = Style.make({ color: tokens.color.link })
