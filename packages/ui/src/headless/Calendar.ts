import { Effect, Schema } from "effect"
import { Held, Reactive } from "spar"
import { month } from "./month.ts"

export const make = Effect.fnUntraced(function* (options: {
  readonly label: string
  readonly autoFocus: boolean
  readonly value: Held.Given<string> | null
}) {
  const held = yield* Held.make("value", Schema.String, "", options.value)
  const parts = yield* month({
    label: options.label,
    several: false,
    range: Reactive.map(held.value, (day) => ({ from: day, to: day })),
    autoFocus: options.autoFocus,
    onPick: (day) => held.ask(day, "choose"),
    onSeen: () => [],
  })

  return { ...parts, value: held.value }
})
