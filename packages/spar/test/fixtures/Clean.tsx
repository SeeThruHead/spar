import { Schema } from "effect"
import { Component } from "spar"

export const CleanView = Component.make({ title: Schema.String }, function CleanView({ title }) {
  return <h1>{title}</h1>
})
