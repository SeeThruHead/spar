import { View } from "spar"

export const Names = View.of((props: { readonly names: Array<string> }) => (
  <output>{props.names.sort().join(", ")}</output>
))
