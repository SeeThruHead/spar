import { Reactive } from "spar"
import { Effect } from "effect"

export const CountView = ({ count }: { readonly count: Reactive.Reactive<number> }) => (
  <output>{Effect.runSync(count.get)}</output>
)
