import { Reactive } from "spar"
import type { Action, Element } from "spar"
import { Row } from "./TableStore.ts"

export const RowView = ({
  id,
  row,
  selected,
  onSelect,
  onRemove,
}: {
  readonly id: string
  readonly row: Reactive.Reactive<typeof Row.Type>
  readonly selected: Reactive.Reactive<boolean>
  readonly onSelect: Action
  readonly onRemove: Action
}) => (
  <tr class={{ danger: selected }}>
    <td class="col-md-1">{id}</td>
    <td class="col-md-4">
      <a class="lbl" onClick={onSelect}>
        {Reactive.map(row, (current) => current.label)}
      </a>
    </td>
    <td class="col-md-1">
      <a class="remove" onClick={onRemove}>
        x
      </a>
    </td>
    <td class="col-md-6" />
  </tr>
)

export const TableView = (props: {
  readonly rows: Element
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
      <h1>Spar</h1>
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
)
