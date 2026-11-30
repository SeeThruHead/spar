import { Part } from "spar"

export const part = (isVertical: boolean): Part.Part =>
  Part.make({ role: "separator", "aria-orientation": isVertical ? "vertical" : "horizontal" })
