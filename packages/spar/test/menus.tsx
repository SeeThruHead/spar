import { Schema } from "effect"
import { Component, Events, Props, UiState } from "spar"

export const MenuView = Component.make(
  { open: Props.State(Schema.Boolean), menu: Props.Element },
  function MenuView({ open, menu }) {
    return (
      <div onPointerdown={Events.stop([])}>
        <button aria-expanded={open} onClick={UiState.update(open, (shown) => !shown)}>
          Options
        </button>
        {menu}
      </div>
    )
  },
)

export const MenuItemsView = Component.make({}, function MenuItemsView() {
  return (
    <ul role="menu" aria-label="Options">
      <li role="menuitem">Rename</li>
    </ul>
  )
})

export const SearchView = Component.make(
  { searches: Props.Reactive(Schema.Finite), onSearch: Props.Action },
  function SearchView({ searches, onSearch }) {
    return (
      <form aria-label="Search" onSubmit={Events.prevent(onSearch)}>
        <button type="submit">Search</button>
        <output aria-label="Searches">{searches}</output>
      </form>
    )
  },
)

export const StatusView = Component.make(
  {
    online: Props.Reactive(Schema.String),
    visible: Props.Reactive(Schema.String),
    wide: Props.Reactive(Schema.String),
    resized: Props.Reactive(Schema.String),
    keys: Props.Reactive(Schema.String),
    ticks: Props.Reactive(Schema.Finite),
  },
  function StatusView({ online, visible, wide, resized, keys, ticks }) {
    return (
      <section aria-label="Status">
        <output aria-label="Resized">{resized}</output>
        <output aria-label="Online">{online}</output>
        <output aria-label="Visible">{visible}</output>
        <output aria-label="Wide">{wide}</output>
        <output aria-label="Keys">{keys}</output>
        <output aria-label="Ticks">{ticks}</output>
      </section>
    )
  },
)
