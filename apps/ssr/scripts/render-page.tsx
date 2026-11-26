import { Layer, Schema } from "effect"
import { For, Reactive, Renderer, Server, Store, compose, withStore } from "spar"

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

const Page = compose(withStore(Table, (table) => ({ rows: table.select.rows })))((props) => (
  <main>
    <h1>Rows</h1>
    <ul>
      <For each={props.rows} by={(row) => String(row.id)}>
        {(row) => <li class="row">{Reactive.map(row, (now) => now.label)}</li>}
      </For>
    </ul>
  </main>
))

export const rendered = Server.renderToString(Page, {
  layer: Layer.merge(Table.layer, Renderer.html),
})
