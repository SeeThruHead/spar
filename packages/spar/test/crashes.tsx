import { Schema } from "effect"
import { Component, Props, Reactive } from "spar"
import { Item } from "./views.tsx"

export const BrokenPartView = Component.make(
  { defect: Schema.Unknown },
  function BrokenPartView({ defect }) {
    return <p role="alert">This part is unavailable: {String(defect)}</p>
  },
)

export const WidgetView = Component.make({ title: Schema.String }, function WidgetView({ title }) {
  return <h2>{title}</h2>
})

export const PageView = Component.make(
  {
    widget: Props.Element,
    label: Props.Reactive(Schema.String),
    reports: Props.Reactive(Schema.Finite),
    onBreak: Props.Action,
    onRename: Props.Action,
  },
  function PageView({ widget, label, reports, onBreak, onRename }) {
    return (
      <main>
        {widget}
        <button onClick={onBreak}>Break</button>
        <button onClick={onRename}>Rename</button>
        <output aria-label="Label">{label}</output>
        <output aria-label="Reports">{reports}</output>
      </main>
    )
  },
)

const shownLabel = (item: Item): string => {
  if (item.label === "Beta") throw new TypeError("Beta cannot be shown")

  return item.label
}

export const FussyItemView = Component.make(
  { item: Props.Reactive(Item) },
  function FussyItemView({ item }) {
    return <li>{Reactive.map(item, shownLabel)}</li>
  },
)
