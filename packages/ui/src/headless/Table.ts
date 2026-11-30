import { Effect, Schema } from "effect"
import { Held, Part, Reactive, UiState } from "spar"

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

export const Sort = Schema.Struct({ column: Schema.String, isDown: Schema.Boolean })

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

export const make = Effect.fnUntraced(function* (options: {
  readonly label: string
  readonly columns: ReadonlyArray<Column>
  readonly rows: Reactive.Reactive<ReadonlyArray<Row>>
  readonly sort: Held.Given<Sort> | null
}) {
  const held = yield* Held.make("sort", Sort, unsorted, options.sort)
  const both = yield* Reactive.zip(options.rows, held.value)

  return {
    sort: held.value,
    rows: UiState.value(Reactive.map(both, ([rows, sort]) => sorted(rows, options.columns, sort))),
    region: Part.make({ role: "region", "aria-label": options.label, tabIndex: 0 }),
    columns: options.columns.map((column) => ({
      ...column,
      header: Part.make({
        "data-kind": column.kind,
        "aria-sort": Reactive.map(held.value, (sort) => directionOf(sort, column.id)),
      }),
      button: Part.make({
        type: "button",
        onClick: held.askWith((sort) => sortAfter(sort, column.id), "press"),
      }),
    })),
  }
})
