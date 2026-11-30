import { Part } from "spar"
import type { Action, Reactive } from "spar"

export const part = (options: {
  readonly pressed: Reactive.Reactive<boolean> | boolean
  readonly onToggle: Action
}): Part.Part =>
  Part.make({ type: "button", "aria-pressed": options.pressed, onClick: options.onToggle })
