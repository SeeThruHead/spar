import { Schema } from "effect"
import { Component, Props, Reactive } from "spar"
import { Item } from "./ShopStore.ts"

export const ItemView = Component.make(
  { item: Props.Reactive(Item), onRemove: Props.Action },
  function ItemView({ item, onRemove }) {
    return (
      <li>
        <span>{Reactive.map(item, (now) => now.name)}</span>{" "}
        <button type="button" onClick={onRemove}>
          Remove {Reactive.map(item, (now) => now.name)}
        </button>
      </li>
    )
  },
)

export const StockView = Component.make({ note: Schema.String }, function StockView({ note }) {
  return <p aria-label="Stock">{note}</p>
})

export const CountingView = Component.make({}, function CountingView() {
  return <p aria-label="Stock">Counting stock</p>
})

export const ShopView = Component.make(
  {
    count: Props.Reactive(Schema.Finite),
    basket: Props.Reactive(Schema.Finite),
    items: Props.Element,
    stock: Props.Element,
    onAdd: Props.Action,
    onPick: Props.Action,
  },
  function ShopView(props) {
    return (
      <main>
        <h1>Corner shop</h1>
        <p>
          <output aria-label="Kinds">{props.count}</output> kinds on the shelf,{" "}
          <output aria-label="Basket">{props.basket}</output> in your basket
        </p>
        <button type="button" onClick={props.onPick}>
          Put one in the basket
        </button>
        <button type="button" onClick={props.onAdd}>
          Stock pears
        </button>
        <ul aria-label="Shelf">{props.items}</ul>
        {props.stock}
      </main>
    )
  },
)
