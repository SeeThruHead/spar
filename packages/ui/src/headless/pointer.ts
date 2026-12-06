import { Effect } from "effect"
import type { Action } from "spar"

export type Pressed = PointerEvent & { readonly currentTarget: HTMLElement }

export const captured = (event: Pressed): Action => {
  const { currentTarget, pointerId } = event

  return Effect.ignore(
    Effect.try({
      try: () => currentTarget.setPointerCapture(pointerId),
      catch: () => "the pointer is gone" as const,
    }),
  )
}
