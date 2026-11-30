import { Global, Style, When } from "@pleat/core"
import { tokens } from "./theme.ts"

const sliding = Global.keyframes("spar-progress", {
  from: { transform: "translateX(0)" },
  to: { transform: "translateX(150%)" },
})

const here = When.marker("spar-progress")

const waiting = When.within(here, When.data("state", "waiting"))

export const root = Style.merge(
  Style.mark(here),
  Style.make({
    overflow: "hidden",
    blockSize: "0.5rem",
    borderRadius: "999px",
    backgroundColor: tokens.color.line,
  }),
)

export const bar = Style.make({
  blockSize: "100%",
  borderRadius: "inherit",
  backgroundColor: tokens.color.accent,
}).pipe(
  Style.when(waiting, {
    inlineSize: "40%",
    animation: `${sliding} 1.4s ease-in-out infinite alternate`,
  }),
  Style.when(When.all(waiting, When.reducedMotion), { animation: "none" }),
)
