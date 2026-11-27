import { Schema } from "effect"
import { Component, Props } from "spar"

export const TeaView = Component.make(
  { name: Props.Reactive(Schema.String) },
  function TeaView({ name }) {
    return <output aria-label="Tea">{name}</output>
  },
)

export const ShelfView = Component.make({ page: Props.Element }, function ShelfView({ page }) {
  return <main>{page}</main>
})

export const NothingView = Component.make({ path: Schema.String }, function NothingView({ path }) {
  return <p>{path}</p>
})
