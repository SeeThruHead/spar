import { Schema } from "effect"
import { Component, Props } from "spar"

export const NoteView = Component.make(
  { id: Schema.String, text: Props.State(Schema.String), onClear: Props.Action },
  function NoteView({ id, text, onClear }) {
    return (
      <li>
        <output aria-label="Note">{text}</output>
        <button onClick={onClear}>Clear {id}</button>
      </li>
    )
  },
)

export const PanelView = Component.make(
  { open: Props.State(Schema.Boolean) },
  function PanelView({ open }) {
    return <aside hidden={open}>Panel</aside>
  },
)

export const BoardView = Component.make(
  {
    title: Props.State(Schema.String),
    notes: Props.Element,
    always: Props.Element,
    sometimes: Props.Element,
  },
  function BoardView({ title, notes, always, sometimes }) {
    return (
      <section>
        <h1>{title}</h1>
        <ul>{notes}</ul>
        {always}
        {sometimes}
      </section>
    )
  },
)

export const TwiceView = Component.make(
  { first: Props.State(Schema.String) },
  function TwiceView({ first }) {
    return <p>{first}</p>
  },
)
