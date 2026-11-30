import { Effect, Schema } from "effect"
import { Props, UiState, View } from "spar"
import type { Reactive } from "spar"

export const Column = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  kind: Schema.Literals(["text", "number"]),
})

export type Column = typeof Column.Type

export const Row = Schema.Struct({
  id: Schema.String,
  cells: Schema.Record(Schema.String, Schema.String),
})

export type Row = typeof Row.Type

const Sort = Schema.Struct({ column: Schema.String, isDown: Schema.Boolean })

export type Sort = typeof Sort.Type

const unsorted: Sort = { column: "", isDown: false }

export const cellOf = (row: Row, column: Column): string => row.cells[column.id] ?? ""

const compared = (column: Column, one: Row, other: Row): number => {
  const [left, right] = [cellOf(one, column), cellOf(other, column)]

  return column.kind === "number" ? Number(left) - Number(right) : left.localeCompare(right, "en")
}

export const sorted = (
  rows: ReadonlyArray<Row>,
  columns: ReadonlyArray<Column>,
  sort: Sort,
): ReadonlyArray<Row> => {
  const column = columns.find(({ id }) => id === sort.column)
  if (column === undefined) return rows

  return rows.toSorted((one, other) =>
    sort.isDown ? compared(column, other, one) : compared(column, one, other),
  )
}

export const sortAfter = (sort: Sort, column: string): Sort => {
  if (sort.column !== column) return { column, isDown: false }

  return sort.isDown ? unsorted : { column, isDown: true }
}

const directionOf = (sort: Sort, column: string): "ascending" | "descending" | "none" => {
  if (sort.column !== column) return "none"

  return sort.isDown ? "descending" : "ascending"
}

export const Table = Effect.fn("Table")(
  function* (props: {
    readonly label: string
    readonly columns: ReadonlyArray<Column>
    readonly rows: Reactive.Reactive<ReadonlyArray<Row>>
    readonly empty: string
  }) {
    const sort = yield* UiState.make("sort", Sort, unsorted)

    return {
      label: props.label,
      columns: props.columns,
      rows: UiState.value(props.rows),
      empty: props.empty,
      sort: UiState.value(sort),
      onSort: (column: string) => UiState.update(sort, (now) => sortAfter(now, column)),
    }
  },
  Effect.map(
    View.of(({ label, columns, rows, empty, sort, onSort }) => (
      <div class="spar-table" role="region" aria-label={label} tabIndex={0}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  data-kind={column.kind}
                  aria-sort={directionOf(sort, column.id)}
                >
                  <button type="button" onClick={() => onSort(column.id)}>
                    {column.title}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted(rows, columns, sort).map((row) => (
              <tr key={row.id}>
                {columns.map((column) => (
                  <td key={column.id} data-kind={column.kind}>
                    {cellOf(row, column)}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>{empty}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    )),
  ),
  Props.of({
    label: Schema.String,
    columns: Schema.Array(Column),
    rows: Props.Reactive(Schema.Array(Row)),
    empty: Schema.String,
  }),
)
