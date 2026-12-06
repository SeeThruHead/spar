import { Effect } from "effect"
import { Reactive, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"
import { GridView } from "./PickerKit.tsx"

const spanText = ({ start, end }: { readonly start: string; readonly end: string }) =>
  `${start}..${end}`

export const SeveralDays = Effect.fn("SeveralDays")(
  function* () {
    const calendar = yield* Headless.Calendar.makeSeveral({
      label: "Days off",
      autoFocus: false,
      value: null,
      initialPage: "2026-11",
      bounds: { latest: "2026-11-20" },
    })

    const owned = yield* Headless.Calendar.makeSeveral({
      label: "Owned",
      autoFocus: false,
      value: { value: Reactive.succeed(["2027-02-14", "2027-01-05"]), onAsk: () => [] },
    })

    return {
      ...calendar,
      picked: Reactive.map(calendar.value, (days) => days.join(" ")),
      ownedTitle: owned.title,
    }
  },
  Effect.map(
    View.of((props) => (
      <section use={props.group}>
        <div use={props.grid}>
          {props.weeks.map((week) => (
            <div key={week.first} role="row">
              {week.days.map((cell) => (
                <div key={cell.index} use={cell.cell}>
                  <button use={cell.day}>{cell.text}</button>
                </div>
              ))}
            </div>
          ))}
        </div>
        <output aria-label="picked">{props.picked}</output>
        <output aria-label="owned month">{props.ownedTitle}</output>
      </section>
    )),
  ),
)

export const Ranges = Effect.fn("Ranges")(
  function* () {
    const owned = yield* UiState.make("owned", Headless.YearPicker.YearRange, {
      start: "2032",
      end: "2034",
    })
    const months = yield* Headless.MonthPicker.makeRange({
      label: "Months",
      autoFocus: false,
      value: null,
      initialPage: "2026",
      bounds: { latest: "2026-10-31" },
    })
    const years = yield* Headless.YearPicker.makeRange({
      label: "Years",
      autoFocus: false,
      value: { value: owned, onAsk: (next) => UiState.set(owned, next) },
    })

    return {
      months,
      years,
      monthsPicked: Reactive.map(months.value, spanText),
      yearsPicked: Reactive.map(years.value, spanText),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <GridView grid={props.months} />
        <GridView grid={props.years} />
        <output aria-label="Picked months">{props.monthsPicked}</output>
        <output aria-label="Picked years">{props.yearsPicked}</output>
      </main>
    )),
  ),
)

export const RangeInputs = Effect.fn("RangeInputs")(
  function* () {
    const months = yield* Headless.MonthPickerInput.makeRange({
      label: "Season",
      name: "season",
      open: null,
      value: null,
      placeholder: "Pick months",
    })
    const years = yield* Headless.YearPickerInput.makeRange({
      label: "Era",
      name: "era",
      open: null,
      value: null,
    })

    return {
      months,
      years,
      pickMonths: months.months.onAsk({ start: "2026-03", end: "2026-05" }, "choose"),
      pickYears: years.years.onAsk({ start: "2030", end: "2033" }, "choose"),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <button use={props.months.trigger}>{props.months.text}</button>
        <button onClick={props.pickMonths}>Pick months</button>
        <input use={props.months.start} />
        <input use={props.months.end} />
        <button use={props.years.trigger}>{props.years.text}</button>
        <button onClick={props.pickYears}>Pick years</button>
        <input use={props.years.start} />
        <input use={props.years.end} />
      </main>
    )),
  ),
)
