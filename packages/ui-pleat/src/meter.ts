import { Style } from "@pleat/core"
import * as Progress from "./progress.ts"
import { small } from "./shared.ts"
import { tokens } from "./theme.ts"

export const root = Style.make({ display: "grid", gap: "0.25rem" })

export const head = Style.make({
  display: "flex",
  justifyContent: "space-between",
  gap: tokens.space.gap,
  fontSize: small,
  fontWeight: 600,
})

const block = Style.make({ display: "block" })

export const track = Style.merge(Progress.root, block)

export const bar = Style.merge(Progress.bar, block)
