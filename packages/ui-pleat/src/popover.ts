import { Style } from "@pleat/core"
import * as Button from "./button.ts"
import { surface } from "./shared.ts"

export const trigger = Style.merge(Button.base, Button.quiet)

export const popup = Style.merge(surface, Style.make({ padding: "0.75rem" }))
