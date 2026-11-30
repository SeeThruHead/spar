import { Schema } from "effect"
import { Component } from "spar"

export const LaterView = Component.make({ id: Schema.String }, function LaterView({ id }) {
  return <h1>Loaded later: {id}</h1>
})
