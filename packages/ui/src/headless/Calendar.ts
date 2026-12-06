import { Effect, Schema } from "effect"
import { Held, Reactive } from "spar"
import { month, pagingOf } from "./month.ts"
import type { Bounds, Paging } from "./month.ts"

export const make = Effect.fnUntraced(function* (
  options: Paging & {
    readonly label: string
    readonly autoFocus: boolean
    readonly value: Held.Given<string> | null
    readonly bounds?: Bounds
  },
) {
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const parts = yield* month({
    ...pagingOf(options),
    label: options.label,
    several: false,
    bounds: options.bounds ?? {},
    range: Reactive.map(held.value, (day) => ({ from: day, to: day })),
    autoFocus: options.autoFocus,
    onPick: (day) => held.ask(day, "choose"),
    onSeen: () => [],
  })

  return { ...parts, value: held.value }
})
