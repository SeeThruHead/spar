import { Schema } from "effect"
import { Component, Props, Reactive, UiState } from "spar"

export const ShelfView = Component.make(
  {
    items: Props.Reactive(Schema.Array(Schema.String)),
    note: Props.State(Schema.String),
    onAdd: Props.Action,
  },
  function ShelfView({ items, note, onAdd }) {
    return (
      <section>
        <output aria-label="Items">{Reactive.map(items, (all) => all.join(", "))}</output>
        <input
          aria-label="Note"
          value={note}
          onInput={(event) => UiState.set(note, event.currentTarget.value)}
        />
        <button onClick={onAdd}>Add tea</button>
      </section>
    )
  },
)
