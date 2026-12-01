import { Style, When } from "@pleat/core"
import { border, font, nearRing } from "./shared.ts"
import { tokens } from "./theme.ts"

export const root = Style.make({
  ...border,
  display: "inline-grid",
  gap: "0.5rem",
  padding: "0.75rem",
  backgroundColor: tokens.color.surface,
})

export const head = Style.make({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  margin: 0,
})

export const title = Style.make({ fontWeight: 600 })

export const grid = Style.make({ borderCollapse: "collapse" })

export const weekday = Style.make({
  padding: "0.25rem",
  color: tokens.color.muted,
  fontSize: "0.75rem",
  fontWeight: 600,
})

const here = When.marker("spar-day")

export const cell = Style.merge(Style.mark(here), Style.make({ padding: "0.125rem" }))

export const day = Style.make({
  ...border,
  ...font,
  inlineSize: "2.5rem",
  blockSize: "2.5rem",
  borderColor: "transparent",
  backgroundColor: "transparent",
  color: tokens.color.text,
  cursor: "pointer",
}).pipe(
  Style.when(When.hover, { borderColor: tokens.color.line }),
  Style.when(When.data("outside"), { color: tokens.color.muted }),
  Style.when(When.aria("disabled", "true"), {
    color: tokens.color.muted,
    textDecoration: "line-through",
    cursor: "default",
  }),
  Style.when(When.all(When.hover, When.aria("disabled", "true")), { borderColor: "transparent" }),
  Style.when(When.within(here, When.selected), {
    backgroundColor: tokens.color.accent,
    color: tokens.color.onAccent,
  }),
  nearRing,
)

export { trigger as step } from "./popover.ts"
