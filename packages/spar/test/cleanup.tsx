import { Schema } from "effect"
import { Component, Props, Reactive } from "spar"

export const Item = Schema.Struct({ id: Schema.String, label: Schema.String })

export type Item = typeof Item.Type

export const RowView = Component.make(
  {
    item: Props.Reactive(Item),
    shared: Props.Reactive(Schema.String),
    marked: Props.Reactive(Schema.Boolean),
    onPick: Props.Action,
  },
  function RowView({ item, shared, marked, onPick }) {
    return (
      <li class={{ marked }}>
        <span>{Reactive.map(item, (current) => current.label)}</span>
        <em>{shared}</em>
        <button type="button" onClick={onPick}>
          Pick
        </button>
      </li>
    )
  },
)

export const ListView = Component.make(
  {
    rows: Props.Element,
    shared: Props.Reactive(Schema.String),
    picks: Props.Reactive(Schema.Finite),
    onMark: Props.Action,
  },
  function ListView({ rows, shared, picks, onMark }) {
    return (
      <section aria-label="Things">
        <p aria-label="Shared">{shared}</p>
        <output aria-label="Picks">{picks}</output>
        <button type="button" onClick={onMark}>
          Mark
        </button>
        <ul>{rows}</ul>
      </section>
    )
  },
)
