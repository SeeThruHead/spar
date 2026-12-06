import { Effect } from "effect"
import { Handle, Part } from "spar"
import type { Reactive } from "spar"

export const make = Effect.fnUntraced(function* (options: {
  readonly active: Reactive.Reactive<boolean>
}) {
  const root = yield* Handle.make

  yield* Handle.trapFocus(root, options.active)

  return { root: Part.make({ ref: root }) }
})
