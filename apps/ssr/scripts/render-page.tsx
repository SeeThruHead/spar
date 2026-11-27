import { Layer, Schema, pipe } from "effect"
import { Component, Props, Reactive, Renderer, Server, Store } from "spar"

const Row = Schema.Struct({ id: Schema.Int, label: Schema.String })

const Rows = Schema.Struct({ rows: Schema.Array(Row) })

type Rows = typeof Rows.Type

class Table extends Store.Tag<Table>()("render-time/Table", {
  state: Rows,
  initialState: {
    rows: Array.from({ length: 1000 }, (_, index) => ({ id: index, label: `Row ${index}` })),
  },
  actions: {},
  selectors: { rows: Store.selector(Schema.Array(Row), (state: Rows) => state.rows) },
}) {}

const RowView = Component.make({ row: Props.Reactive(Row) }, function RowView({ row }) {
  return <li class="row">{Reactive.map(row, (now) => now.label)}</li>
})

const PageView = Component.make({ rows: Props.Element }, function PageView({ rows }) {
  return (
    <main>
      <h1>Rows</h1>
      <ul>{rows}</ul>
    </main>
  )
})

const Page = Component.make(
  {},
  function* Page() {
    const table = yield* Table
    const rows = yield* pipe(
      table.select.rows,
      Reactive.mapBy(
        (row: typeof Row.Type) => String(row.id),
        RowView,
        (row) => ({ row }),
      ),
    )

    return { rows }
  },
  PageView,
)

export const rendered = Server.renderToString(Page, {
  layer: Layer.merge(Table.layer, Renderer.html),
})
