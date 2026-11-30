import { Calc, Style, When } from "@pleat/core"
import { tokens } from "./theme.ts"

export const tall = "2.75rem"

export const small = "0.875rem"

export const border = {
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: tokens.color.line,
  borderRadius: tokens.radius.control,
} as const

export const inner = Calc.subtract(tokens.radius.control, "2px")

export const outer = Calc.multiply(tokens.radius.control, 2)

const focusRing = (offset: string) =>
  ({ outline: "2px solid", outlineColor: tokens.color.focus, outlineOffset: offset }) as const

export const ring = Style.when(When.focusVisible, focusRing("2px"))

export const nearRing = Style.when(When.focusVisible, focusRing("1px"))

export const innerRing = Style.when(When.focusVisible, focusRing("-2px"))

export const font = {
  fontFamily: "inherit",
  fontSize: "inherit",
  lineHeight: "inherit",
  fontWeight: "inherit",
  fontVariantNumeric: "inherit",
} as const

export const list = Style.make({ margin: 0, padding: 0, listStyle: "none" })

export const surface = Style.make({
  ...border,
  boxSizing: "border-box",
  overflow: "auto",
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  boxShadow: tokens.shadow.overlay,
})

export const chosen = {
  backgroundColor: tokens.color.accent,
  borderColor: tokens.color.accent,
  color: tokens.color.onAccent,
} as const

export const control = Style.make({
  ...border,
  ...font,
  minHeight: tall,
  paddingBlock: 0,
  paddingInline: "0.75rem",
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
})

export const bare = Style.make({
  ...font,
  borderWidth: 0,
  borderStyle: "none",
  borderColor: "currentcolor",
  backgroundColor: "transparent",
  color: tokens.color.text,
  cursor: "pointer",
})

const unfolded = Style.make({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: tokens.space.gap,
  inlineSize: "100%",
  minHeight: tall,
  paddingBlock: 0,
  paddingInline: "0.25rem",
  fontWeight: 600,
  textAlign: "start",
}).pipe(
  Style.when(When.after, { content: '"+"', color: tokens.color.muted }),
  Style.when(When.all(When.open, When.after), { content: '"\\2212"' }),
  innerRing,
)

export const unfolding = Style.merge(bare, unfolded)
