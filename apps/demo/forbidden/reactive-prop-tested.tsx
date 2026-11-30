import type { Reactive } from "spar"

export const Panel = ({ open }: { readonly open: Reactive.Reactive<boolean> }) => (
  <p>{open ? "Open" : "Closed"}</p>
)
