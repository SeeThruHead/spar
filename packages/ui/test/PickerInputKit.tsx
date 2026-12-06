import { Effect, Schema } from "effect"
import { Part, UiState, View } from "spar"
import type { Action, Held, Reactive } from "spar"
import * as Headless from "../src/headless/index.ts"

type Shown = {
  readonly trigger: Part.Part
  readonly clear: Part.Part
  readonly field: Part.InputPart
  readonly text: Reactive.Reactive<string>
}

type Setup = {
  readonly initial: string
  readonly namedBy?: "trigger" | "label"
  readonly format?: (value: string) => string
  readonly placeholder?: false
}

const PickerView = View.of(
  ({
    picker,
    label,
    pick,
  }: {
    readonly picker: Shown
    readonly label: Part.Part
    readonly pick: Action
  }) => (
    <main>
      <label use={label}>Due</label>
      <button use={picker.trigger}>{picker.text}</button>
      <button use={picker.clear}>×</button>
      <button onClick={pick}>Pick</button>
      <input use={picker.field} />
    </main>
  ),
)

const options = (setup: Setup, value: UiState.UiState<string>) => ({
  label: "Due",
  name: "due",
  open: null,
  value: { value, onAsk: (next: string) => UiState.set(value, next) },
  ...(setup.placeholder === false ? {} : { placeholder: "Pick one" }),
  ...(setup.namedBy === undefined ? {} : { namedBy: setup.namedBy, id: "due" }),
  ...(setup.format === undefined ? {} : { format: setup.format }),
})

const shown = (picker: Shown & { readonly given: Held.Given<string> }, next: string) => ({
  picker,
  label: Part.make({ for: "due" }),
  pick: picker.given.onAsk(next, "choose"),
})

export const DayInput = (setup: Setup) =>
  Effect.fn("DayInput")(function* () {
    const value = yield* UiState.make("picked", Schema.String, setup.initial)
    const picker = yield* Headless.DatePicker.make(options(setup, value))

    return shown({ ...picker, given: picker.day }, "2026-03-05")
  }, Effect.map(PickerView))

export const MonthInput = (setup: Setup) =>
  Effect.fn("MonthInput")(function* () {
    const value = yield* UiState.make("picked", Schema.String, setup.initial)
    const picker = yield* Headless.MonthPickerInput.make(options(setup, value))

    return shown({ ...picker, given: picker.month }, "2026-03")
  }, Effect.map(PickerView))

export const YearInput = (setup: Setup) =>
  Effect.fn("YearInput")(function* () {
    const value = yield* UiState.make("picked", Schema.String, setup.initial)
    const picker = yield* Headless.YearPickerInput.make(options(setup, value))

    return shown({ ...picker, given: picker.year }, "2031")
  }, Effect.map(PickerView))
