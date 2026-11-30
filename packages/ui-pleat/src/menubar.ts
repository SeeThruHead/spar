import { Style } from "@pleat/core"
import { border, list } from "./shared.ts"

export {
  check,
  group,
  item,
  label,
  link,
  popup,
  radio,
  separator,
  submenu,
  trigger,
} from "./menu.ts"

export const bar = Style.merge(
  list,
  Style.make({ ...border, display: "flex", flexWrap: "wrap", gap: "0.25rem", padding: "0.25rem" }),
)
