import { Schema } from "effect"
import { Component, Props, Router } from "spar"

export const TallyView = Component.make(
  { label: Schema.String, count: Props.Reactive(Schema.Finite), onAdd: Props.Action },
  function Tally({ label, count, onAdd }) {
    return (
      <p>
        <output aria-label={`${label} count`}>{count}</output>
        <button type="button" onClick={onAdd}>
          Add to {label}
        </button>
      </p>
    )
  },
)

export const PairView = Component.make(
  { first: Props.Element, second: Props.Element },
  function Pair({ first, second }) {
    return (
      <section>
        {first}
        {second}
      </section>
    )
  },
)

export const OrdersView = Component.make(
  { status: Props.Reactive(Schema.String), count: Props.Reactive(Schema.Finite) },
  function Orders({ status, count }) {
    return (
      <p>
        <output aria-label="Orders status">{status}</output>
        <output aria-label="Orders count">{count}</output>
      </p>
    )
  },
)

export const FeedView = Component.make(
  {
    items: Props.Reactive(Schema.String),
    state: Props.Reactive(Schema.String),
    more: Props.Reactive(Schema.String),
    onMore: Props.Action,
  },
  function Feed({ items, state, more, onMore }) {
    return (
      <p>
        <output aria-label="Feed items">{items}</output>
        <output aria-label="Feed state">{state}</output>
        <output aria-label="Feed more">{more}</output>
        <button type="button" onClick={onMore}>
          More
        </button>
      </p>
    )
  },
)

export const ShelfView = Component.make({ orders: Props.Element }, function Shelf({ orders }) {
  return <section>{orders}</section>
})

export const MarkView = Component.make(
  { marked: Props.Reactive(Schema.Boolean), rows: Props.Element },
  function Mark({ marked, rows }) {
    return (
      <section>
        <p aria-label="mark" class={{ on: marked }}>
          mark
        </p>
        <ul>{rows}</ul>
      </section>
    )
  },
)

export const LineView = Component.make(
  { text: Props.Reactive(Schema.String) },
  function Line({ text }) {
    return <li>{text}</li>
  },
)

export const DoorView = Component.make({ orders: Router.Link }, function Door({ orders }) {
  return (
    <main>
      <h1>Home</h1>
      <a
        href={orders.href}
        onClick={orders.onClick}
        onPointerenter={orders.onIntent}
        onFocus={orders.onIntent}
      >
        Orders of 7
      </a>
    </main>
  )
})

export const HallView = Component.make({ page: Props.Element }, function Hall({ page }) {
  return <div>{page}</div>
})
