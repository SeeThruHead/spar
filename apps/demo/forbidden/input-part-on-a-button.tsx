import type { Part } from "spar"

export const Trigger = (props: { readonly field: Part.InputPart }) => (
  <button use={props.field}>Open</button>
)
