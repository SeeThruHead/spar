import { Effect } from "effect"
import { Held } from "spar"
import { month, pagingOf } from "./month.ts"
import type { Bounds, Paging } from "./month.ts"
import { Span, noSpan, ordered, pickingSpan } from "./picked.ts"

export const DateRange = Span

export type DateRange = Span

export const noDays: DateRange = noSpan

export { ordered }

export const make = Effect.fnUntraced(function* (
  options: Paging & {
    readonly label: string
    readonly autoFocus: boolean
    readonly value: Held.Given<DateRange> | null
    readonly bounds?: Bounds
  },
) {
  const held = yield* Held.make("value", DateRange, noDays, options.value)
  const span = yield* pickingSpan(held)
  const parts = yield* month({
    ...pagingOf(options),
    label: options.label,
    several: true,
    bounds: options.bounds ?? {},
    picked: span.picked,
    autoFocus: options.autoFocus,
    onPick: span.onPick,
    onSeen: span.onSeen,
  })

  return { ...parts, value: held.value }
})
