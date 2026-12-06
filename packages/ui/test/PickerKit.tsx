import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import type { Part } from "spar"
import * as Headless from "../src/headless/index.ts"

type Cell = {
  readonly index: number
  readonly text: Reactive.Reactive<string>
  readonly cell: Part.Part
  readonly period: Part.Part
}

type Grid = {
  readonly title: Reactive.Reactive<string>
  readonly group: Part.Part
  readonly grid: Part.Part
  readonly previous: Part.Part
  readonly next: Part.Part
  readonly rows: ReadonlyArray<{ readonly first: number; readonly cells: ReadonlyArray<Cell> }>
}

export const GridView = View.of(({ grid }: { readonly grid: Grid }) => (
  <div use={grid.group}>
    <button use={grid.previous}>‹</button>
    <span>{grid.title}</span>
    <button use={grid.next}>›</button>
    <table use={grid.grid}>
      <tbody>
        {grid.rows.map((row) => (
          <tr key={`row-${row.first}`}>
            {row.cells.map((each) => (
              <td key={`cell-${each.index}`} use={each.cell}>
                <button use={each.period}>{each.text}</button>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
))

export const Pickers = Effect.fn("Pickers")(
  function* () {
    const month = yield* UiState.make("month", Schema.String, "2026-11")
    const months = yield* Headless.MonthPicker.make({
      label: "Month",
      autoFocus: true,
      value: { value: month, onAsk: (picked) => UiState.set(month, picked) },
      bounds: { earliest: "2026-02-10", latest: "2027-03-01" },
    })
    const years = yield* Headless.YearPicker.make({
      label: "Year",
      autoFocus: false,
      value: null,
      initialPage: "2031",
    })

    return { months, years, month, year: years.value }
  },
  Effect.map(
    View.of(({ months, years, month, year }) => (
      <main>
        <GridView grid={months} />
        <GridView grid={years} />
        <output aria-label="Picked month">{month}</output>
        <output aria-label="Picked year">{year}</output>
      </main>
    )),
  ),
)

export const Plain = Effect.fn("Plain")(
  function* () {
    return {
      months: yield* Headless.MonthPicker.make({ label: "Month", autoFocus: false, value: null }),
      years: yield* Headless.YearPicker.make({ label: "Year", autoFocus: false, value: null }),
      chosen: yield* Headless.YearPicker.make({
        label: "Born",
        autoFocus: false,
        value: { value: Reactive.succeed("1987"), onAsk: () => [] },
      }),
    }
  },
  Effect.map(
    View.of(({ months, years, chosen }) => (
      <main>
        <GridView grid={months} />
        <GridView grid={years} />
        <GridView grid={chosen} />
      </main>
    )),
  ),
)
