import { Style } from "@pleat/core"
import { ring } from "./shared.ts"
import { tokens } from "./theme.ts"

export { check, group, item, label, link, popup, radio, separator, submenu } from "./menu.ts"

export const area = Style.make({ borderRadius: tokens.radius.control }).pipe(ring)

export const point = Style.make({ position: "fixed", inlineSize: 0, blockSize: 0 })
