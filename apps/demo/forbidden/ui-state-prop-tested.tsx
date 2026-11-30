import { UiState, View } from "spar"

export const Menu = View.of(({ open }: { readonly open: UiState.UiState<boolean> }) => (
  <p title={open ? "Open" : "Closed"} />
))
