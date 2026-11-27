import { Effect, Schema } from "effect"
import { Component, Props } from "spar"

export const CountView = Component.make(
  { count: Props.Reactive(Schema.Finite) },
  function CountView({ count }) {
    return <output>{Effect.runSync(count.get)}</output>
  },
)
