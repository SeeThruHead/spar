import { Style, When } from "@pleat/core"
import { control, ring, small, tall } from "./shared.ts"
import { tokens } from "./theme.ts"

export const root = Style.make({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "0.25rem",
  fontSize: small,
  fontWeight: 600,
  marginBlock: tokens.space.gap,
})

export const input = Style.merge(
  control,
  Style.make({}).pipe(Style.when(When.invalid, { borderColor: tokens.color.problem }), ring),
)

export const hint = Style.make({
  margin: 0,
  fontWeight: 400,
  color: tokens.color.muted,
  fontSize: small,
})

export const problem = Style.make({
  margin: 0,
  overflowWrap: "anywhere",
  fontWeight: 400,
  minHeight: "1.25rem",
  color: tokens.color.problem,
  fontSize: small,
})

export const check = Style.make({
  display: "flex",
  alignItems: "center",
  gap: tokens.space.gap,
  minHeight: tall,
})

export const box = Style.make({ inlineSize: "1.25rem", blockSize: "1.25rem" })
