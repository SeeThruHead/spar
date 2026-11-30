import { View } from "spar"

export const Names = View.of(({ names }: { readonly names: ReadonlyArray<string> }) => (
  <ol>
    {names.map((name, index) => (
      <li key={index}>{name}</li>
    ))}
  </ol>
))
