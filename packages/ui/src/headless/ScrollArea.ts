import { Part } from "spar"

export const part = (label: string): Part.Part =>
  Part.make({ role: "region", "aria-label": label, tabIndex: 0 })
