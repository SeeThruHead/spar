import type { Action } from "spar"

type Behaviour = { readonly onClick: Action }

export const Trigger = (props: { readonly tip: Behaviour; readonly menu: Behaviour }) => (
  <button {...props.tip} {...props.menu}>
    Open
  </button>
)
