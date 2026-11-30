import { Style, When } from "@pleat/core"
import { bare, ring, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export const region = Style.make({ overflowX: "auto" }).pipe(ring)

export const table = Style.make({ inlineSize: "100%", borderCollapse: "collapse" })

export const caption = Style.make({
  paddingBlockEnd: "0.5rem",
  textAlign: "start",
  fontWeight: 600,
})

const here = When.marker("spar-column")

export const cell = Style.merge(
  Style.mark(here),
  Style.make({
    paddingBlock: "0.5rem",
    paddingInline: "0.75rem",
    borderBlockEndWidth: "1px",
    borderBlockEndStyle: "solid",
    borderBlockEndColor: tokens.color.line,
    textAlign: "start",
  }).pipe(
    Style.when(When.data("kind", "number"), {
      textAlign: "end",
      fontVariantNumeric: "tabular-nums",
    }),
  ),
)

export const header = cell

const sorted = (direction: string) => When.within(here, When.aria("sort", direction))

export const sort = Style.merge(
  bare,
  Style.make({ minHeight: tall, padding: 0, fontWeight: 600 }).pipe(
    Style.when(When.all(sorted("ascending"), When.after), { content: '" \\2191"' }),
    Style.when(When.all(sorted("descending"), When.after), { content: '" \\2193"' }),
    ring,
  ),
)
