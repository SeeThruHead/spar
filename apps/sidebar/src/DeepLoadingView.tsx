import { Component, Props } from "spar"
import { Org } from "./Deep.ts"

export const DeepLoadingView = Component.make(
  { params: Props.Reactive(Org) },
  function DeepLoadingView() {
    return <p role="status">Loading the page</p>
  },
)
