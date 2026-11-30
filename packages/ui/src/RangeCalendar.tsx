import { Effect, Schema } from "effect"
import { Props, Reactive, UiState, View } from "spar"
import type { Action } from "spar"
import { MonthView, month } from "./Month.tsx"

export const DateRange = Schema.Struct({ start: Schema.String, end: Schema.String })

export type DateRange = typeof DateRange.Type

export const ordered = (one: string, other: string): DateRange =>
  one <= other ? { start: one, end: other } : { start: other, end: one }

const Picking = Schema.Struct({ from: Schema.String, to: Schema.String })

const notPicking = { from: "", to: "" }

export const RangeCalendar = Effect.fn("RangeCalendar")(
  function* (props: {
    readonly label: string
    readonly value: Reactive.Reactive<DateRange>
    readonly autoFocus: boolean
    readonly onChange: (given: DateRange) => Action
  }) {
    const picking = yield* UiState.make("picking", Picking, notPicking)
    const seen = yield* Reactive.zip(picking, props.value)
    const picked = (day: string): Action =>
      Effect.map(picking.get, ({ from }) =>
        from === ""
          ? UiState.set(picking, { from: day, to: day })
          : [UiState.set(picking, notPicking), props.onChange(ordered(from, day))],
      )
    const passed = (day: string): Action =>
      Effect.map(picking.get, ({ from, to }) =>
        from === "" || to === day ? [] : UiState.set(picking, { from, to: day }),
      )
    const range = Reactive.map(seen, ([{ from, to }, value]) =>
      from === "" ? value : ordered(from, to),
    )

    return yield* month({
      label: props.label,
      several: true,
      range: Reactive.map(range, ({ start, end }) => ({ from: start, to: end })),
      autoFocus: props.autoFocus,
      onPick: picked,
      onSeen: passed,
    })
  },
  Effect.map(View.of(MonthView)),
  Props.of({
    label: Schema.String,
    value: Props.Reactive(DateRange),
    autoFocus: Schema.Boolean,
    onChange: Props.Callback(DateRange),
  }),
)
