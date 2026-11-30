import { Effect } from "effect"
import { View } from "spar"
import type { Action } from "spar"
import type { Row } from "../shared/rows.ts"
import { TableStore } from "../spar/TableStore.ts"

const TableView = View.of(
  (props: {
    readonly rows: ReadonlyArray<Row>
    readonly selected: number | null
    readonly onSelect: (id: number) => Action
    readonly onRemove: (id: number) => Action
    readonly onRun: Action
    readonly onRunLots: Action
    readonly onAdd: Action
    readonly onUpdate: Action
    readonly onUpdateOne: Action
    readonly onClear: Action
    readonly onSwap: Action
  }) => (
    <div id="main">
      <div class="jumbotron">
        <h1>Spar, plain views</h1>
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
        <tbody id="tbody">
          {props.rows.map((row) => (
            <tr key={row.id} class={{ danger: row.id === props.selected }}>
              <td class="col-md-1">{row.id}</td>
              <td class="col-md-4">
                <a class="lbl" onClick={() => props.onSelect(row.id)}>
                  {row.label}
                </a>
              </td>
              <td class="col-md-1">
                <a class="remove" onClick={() => props.onRemove(row.id)}>
                  x
                </a>
              </td>
              <td class="col-md-6" />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
)

export const Table = Effect.fn("Table")(function* () {
  const store = yield* TableStore

  return {
    rows: store.select.rows,
    selected: store.select.selected,
    onSelect: (id: number) => store.commands.selected({ id }),
    onRemove: (id: number) => store.commands.removed({ id }),
    onRun: store.commands.created({ count: 1000 }),
    onRunLots: store.commands.created({ count: 10_000 }),
    onAdd: store.commands.appended({ count: 1000 }),
    onUpdate: store.commands.updated(),
    onUpdateOne: store.commands.oneUpdated(),
    onClear: store.commands.cleared(),
    onSwap: store.commands.swapped(),
  }
}, Effect.map(TableView))
