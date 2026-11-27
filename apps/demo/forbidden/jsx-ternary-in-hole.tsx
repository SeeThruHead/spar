import { Schema } from "effect"
import { Component } from "spar"
export const PanelView = Component.make({ open: Schema.Boolean }, function PanelView({ open }) {
  return <section>{open ? <p>Open</p> : <p>Closed</p>}</section>
})
