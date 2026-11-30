import { Style } from "@pleat/core"
import { border } from "./shared.ts"

export { root as tool } from "./toggle.ts"

export const bar = Style.make({
  ...border,
  display: "flex",
  flexWrap: "wrap",
  rowGap: "0.25rem",
  columnGap: "0.75rem",
  padding: "0.25rem",
})

export const group = Style.make({ display: "flex", flexWrap: "wrap", gap: "0.25rem" })
