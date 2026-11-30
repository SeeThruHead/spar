import { View } from "spar"

export const Names = View.of(({ names }: { readonly names: ReadonlyArray<string> }) => (
  <ul>
    {names.map((name) => (
      <li>{name}</li>
    ))}
  </ul>
))
