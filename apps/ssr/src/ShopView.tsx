import type { Action, Element } from "spar"
import type { Item } from "./ShopStore.ts"

export const StockView = ({ note }: { readonly note: string }) => <p aria-label="Stock">{note}</p>

export const CountingView = () => <p aria-label="Stock">Counting stock</p>

export const ShopView = (props: {
  readonly count: number
  readonly basket: number
  readonly items: ReadonlyArray<Item>
  readonly stock: Element
  readonly onRemove: (id: string) => Action
  readonly onAdd: Action
  readonly onPick: Action
}) => (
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
    <ul aria-label="Shelf">
      {props.items.map((item) => (
        <li key={item.id}>
          <span>{item.name}</span>{" "}
          <button type="button" onClick={() => props.onRemove(item.id)}>
            Remove {item.name}
          </button>
        </li>
      ))}
    </ul>
    {props.stock}
  </main>
)
