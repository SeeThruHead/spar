import { Style } from "@pleat/core"
import { control, ring } from "./shared.ts"

export { option, popup } from "./listbox.ts"

export const input = Style.merge(control, Style.make({}).pipe(ring))
