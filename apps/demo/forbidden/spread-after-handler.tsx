import type { Action } from "spar"

type Behaviour = { readonly onClick?: Action }

export const Trigger = (props: { readonly tip: Behaviour; readonly onOpen: Action }) => (
  <button onClick={props.onOpen} {...props.tip}>
    Open
  </button>
)
