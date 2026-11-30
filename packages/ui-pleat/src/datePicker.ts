import { Style } from "@pleat/core"
import * as Popover from "./popover.ts"
import { small } from "./shared.ts"

export { trigger } from "./popover.ts"

export const label = Style.make({ display: "block", fontSize: small, fontWeight: 600 })

export const popup = Style.merge(Popover.popup, Style.make({ padding: 0 }))
