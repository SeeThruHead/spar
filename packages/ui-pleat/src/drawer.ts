import { Style, When } from "@pleat/core"
import * as Dialog from "./dialog.ts"
import { outer } from "./shared.ts"
import { tokens } from "./theme.ts"

export { close, title, trigger } from "./dialog.ts"

export const backdrop = Style.merge(
  Dialog.backdrop,
  Style.make({ padding: 0, placeItems: "stretch", overflow: "hidden" }),
)

const lying = { inlineSize: "100%", maxBlockSize: "80dvh" } as const

const standing = { inlineSize: "min(22rem, 85vw)", blockSize: "100%" } as const

export const popup = Style.make({
  boxSizing: "border-box",
  overflow: "auto",
  padding: "1.25rem",
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  boxShadow: tokens.shadow.overlay,
}).pipe(
  Style.when(When.side("bottom"), {
    ...lying,
    alignSelf: "end",
    borderStartStartRadius: outer,
    borderStartEndRadius: outer,
  }),
  Style.when(When.side("top"), { ...lying, alignSelf: "start" }),
  Style.when(When.side("left"), { ...standing, justifySelf: "left" }),
  Style.when(When.side("right"), { ...standing, justifySelf: "right" }),
)

export const grip = Style.make({ touchAction: "none", cursor: "grab", userSelect: "none" })
