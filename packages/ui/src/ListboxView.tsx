import { Schema } from "effect"
import { Component, Overlay, Props } from "spar"

export const ListboxOptionView = Component.make(
  {
    label: Schema.String,
    handle: Props.Handle,
    selected: Props.Reactive(Schema.Boolean),
    onChoose: Props.Action,
    onKey: Props.Handler("keydown"),
  },
  function ListboxOptionView({ label, handle, selected, onChoose, onKey }) {
    return (
      <li
        ref={handle}
        role="option"
        tabIndex={-1}
        aria-selected={selected}
        onClick={onChoose}
        onKeydown={onKey}
      >
        {label}
      </li>
    )
  },
)

export const ListboxListView = Component.make(
  {
    id: Schema.String,
    label: Schema.String,
    place: Overlay.Placement,
    options: Schema.Array(Props.Element),
  },
  function ListboxListView({ id, label, place, options }) {
    return (
      <ul id={id} role="listbox" class="spar-menu spar-listbox" aria-label={label} style={place}>
        {options}
      </ul>
    )
  },
)

export const ListboxView = Component.make(
  {
    label: Schema.String,
    listId: Schema.String,
    name: Schema.String,
    value: Props.Reactive(Schema.String),
    shown: Props.Reactive(Schema.String),
    trigger: Props.Handle,
    open: Props.Reactive(Schema.Boolean),
    onToggle: Props.Action,
    onKey: Props.Handler("keydown"),
    list: Props.Element,
  },
  function ListboxView(props) {
    return (
      <span class="spar-anchor">
        <button
          ref={props.trigger}
          type="button"
          role="combobox"
          class="spar-button spar-quiet spar-listbox-button"
          aria-label={props.label}
          aria-haspopup="listbox"
          aria-controls={props.listId}
          aria-expanded={props.open}
          onClick={props.onToggle}
          onKeydown={props.onKey}
        >
          {props.shown}
        </button>
        <input type="hidden" name={props.name} value={props.value} />
        {props.list}
      </span>
    )
  },
)
