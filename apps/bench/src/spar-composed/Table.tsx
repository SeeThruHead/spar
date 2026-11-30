import { Effect, pipe } from "effect"
import { Reactive } from "spar"
import type { Row } from "../shared/rows.ts"
import { TableStore } from "../spar/TableStore.ts"
import { RowView } from "../spar/TableView.tsx"

export const Table = Effect.fn("Table")(
  function* () {
    const store = yield* TableStore
    const rows = yield* pipe(
      store.select.rows,
      Reactive.mapBy(
        (row: Row) => String(row.id),
        RowView,
        (row, id) => ({
          id,
          row,
          selected: Reactive.map(store.select.selected, (selected) => String(selected) === id),
          onSelect: store.commands.selected({ id: Number(id) }),
          onRemove: store.commands.removed({ id: Number(id) }),
        }),
      ),
    )

    return {
      rows,
      onRun: store.commands.created({ count: 1000 }),
      onRunLots: store.commands.created({ count: 10_000 }),
      onAdd: store.commands.appended({ count: 1000 }),
      onUpdate: store.commands.updated(),
      onUpdateOne: store.commands.oneUpdated(),
      onClear: store.commands.cleared(),
      onSwap: store.commands.swapped(),
    }
  },
  Effect.map((props) => (
    <div id="main">
      <div class="jumbotron">
        <h1>Spar, composed</h1>
        <button id="run" onClick={props.onRun}>
          Create 1,000 rows
        </button>
        <button id="runlots" onClick={props.onRunLots}>
          Create 10,000 rows
        </button>
        <button id="add" onClick={props.onAdd}>
          Append 1,000 rows
        </button>
        <button id="update" onClick={props.onUpdate}>
          Update every 10th row
        </button>
        <button id="updateone" onClick={props.onUpdateOne}>
          Update one row
        </button>
        <button id="clear" onClick={props.onClear}>
          Clear
        </button>
        <button id="swaprows" onClick={props.onSwap}>
          Swap rows
        </button>
      </div>
      <table>
        <tbody id="tbody">{props.rows}</tbody>
      </table>
    </div>
  )),
)
