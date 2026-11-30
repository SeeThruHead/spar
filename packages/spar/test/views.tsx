import { Schema } from "effect"
import { Component, Props, Reactive, UiState } from "spar"

export const Item = Schema.Struct({ id: Schema.String, label: Schema.String })

export type Item = typeof Item.Type

export const ItemView = Component.make({ item: Props.Reactive(Item) }, function ItemView({ item }) {
  return <li>{Reactive.map(item, (current) => current.label)}</li>
})

export const BoardView = Component.make(
  { total: Props.Reactive(Schema.Finite), rows: Props.Element, onAdd: Props.Action },
  function BoardView({ total, rows, onAdd }) {
    return (
      <section aria-label="Board">
        <output aria-label="Total">{total}</output>
        <button onClick={onAdd}>Add item</button>
        <ul aria-label="Items">{rows}</ul>
      </section>
    )
  },
)

export const DetailsView = Component.make({ note: Schema.String }, function DetailsView({ note }) {
  return <p role="note">{note}</p>
})

export const DisclosureView = Component.make(
  { open: Props.State(Schema.Boolean), details: Props.Element },
  function DisclosureView({ open, details }) {
    return (
      <section aria-label="Disclosure">
        <button onClick={UiState.update(open, (shown) => !shown)}>Toggle details</button>
        {details}
      </section>
    )
  },
)

export const LoadingView = Component.make({ id: Schema.String }, function LoadingView({ id }) {
  return <p role="status">Loading {id}</p>
})

export const LoadedView = Component.make({ title: Schema.String }, function LoadedView({ title }) {
  return <h2>{title}</h2>
})

const Failure = Schema.TaggedStruct("LoadFailed", { message: Schema.String })

export const FailedView = Component.make({ error: Failure }, function FailedView({ error }) {
  return <p role="alert">{error.message}</p>
})
