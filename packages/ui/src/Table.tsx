import { Effect, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Reactive } from "spar"
import * as Headless from "./headless/Table.ts"

export { Column, Row, cellOf, sortAfter, sorted } from "./headless/Table.ts"

export type Sort = Headless.Sort

export const Table = Effect.fn("Table")(
  function* (props: {
    readonly label: string
    readonly columns: ReadonlyArray<Headless.Column>
    readonly rows: Reactive.Reactive<ReadonlyArray<Headless.Row>>
    readonly empty: string
    readonly sort?: Held.Given<Sort>
  }) {
    const parts = yield* Headless.make({
      label: props.label,
      columns: props.columns,
      rows: props.rows,
      sort: props.sort ?? null,
    })

    return { label: props.label, empty: props.empty, parts, rows: parts.rows }
  },
  Effect.map(
    View.of(({ label, empty, parts, rows }) => (
      <div use={parts.region} class="spar-table">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              {parts.columns.map((column) => (
                <th key={column.id} use={column.header} scope="col">
                  <button use={column.button}>{column.title}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {parts.columns.map((column) => (
                  <td key={column.id} data-kind={column.kind}>
                    {Headless.cellOf(row, column)}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={parts.columns.length}>{empty}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    )),
  ),
  Props.of({
    label: Schema.String,
    columns: Schema.Array(Headless.Column),
    rows: Props.Reactive(Schema.Array(Headless.Row)),
    empty: Schema.String,
    sort: Schema.optionalKey(Held.Given(Headless.Sort)),
  }),
)
