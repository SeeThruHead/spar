import { Schema } from "effect"
import { Component } from "spar"

export const MappedView = Component.make(
  { items: Schema.Array(Schema.String) },
  function MappedView({ items }) {
    return (
      <ul>
        {items.map((item) => (
          <li>{item}</li>
        ))}
      </ul>
    )
  },
)
