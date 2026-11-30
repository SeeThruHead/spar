import { Style, When } from "@pleat/core"
import { bare, ring, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

const here = When.marker("spar-switch")

export const root = Style.mergeAll([
  bare,
  Style.mark(here),
  Style.make({
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.space.gap,
    minHeight: tall,
  }).pipe(ring),
])

export const thumb = Style.make({
  inlineSize: "2.5rem",
  blockSize: "1.5rem",
  borderRadius: "999px",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: tokens.color.line,
  backgroundColor: tokens.color.raised,
  boxShadow: `inset 1.1rem 0 0 -0.2rem ${tokens.color.muted.reference}`,
}).pipe(
  Style.when(When.within(here, When.checked), {
    backgroundColor: tokens.color.accent,
    boxShadow: `inset -1.1rem 0 0 -0.2rem ${tokens.color.onAccent.reference}`,
  }),
)
