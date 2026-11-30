import { Schema } from "effect"
import { Component } from "spar"
export const ListView = Component.make(
  { items: Schema.Array(Schema.String) },
  function ListView({ items }) {
    return (
      <ul>
        {items.map((item) => (
          <li>{item}</li>
        ))}
      </ul>
    )
  },
)
