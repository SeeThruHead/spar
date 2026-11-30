import { Schema } from "effect"
import { Component, Props } from "spar"

export const TabView = Component.make(
  {
    id: Schema.String,
    title: Schema.String,
    handle: Props.Handle,
    selected: Props.Reactive(Schema.Boolean),
    tabIndex: Props.Reactive(Schema.Finite),
    onSelect: Props.Handler("click"),
    onKey: Props.Handler("keydown"),
  },
  function TabView(props) {
    return (
      <button
        ref={props.handle}
        type="button"
        role="tab"
        id={`${props.id}-tab`}
        aria-controls={`${props.id}-panel`}
        aria-selected={props.selected}
        tabIndex={props.tabIndex}
        onClick={props.onSelect}
        onKeydown={props.onKey}
      >
        {props.title}
      </button>
    )
  },
)

export const TabPanelView = Component.make(
  { id: Schema.String, hidden: Props.Reactive(Schema.Boolean), content: Props.Element },
  function TabPanelView({ id, hidden, content }) {
    return (
      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab`}
        hidden={hidden}
        tabIndex={0}
      >
        {content}
      </div>
    )
  },
)

export const TabsView = Component.make(
  { label: Schema.String, tabs: Schema.Array(Props.Element), panels: Schema.Array(Props.Element) },
  function TabsView({ label, tabs, panels }) {
    return (
      <div class="spar-tabs">
        <div role="tablist" aria-label={label}>
          {tabs}
        </div>
        {panels}
      </div>
    )
  },
)
