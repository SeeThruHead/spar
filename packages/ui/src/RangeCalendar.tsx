import { Effect, Schema } from "effect"
import { Props, View } from "spar"
import type { Action, Reactive } from "spar"
import * as Headless from "./headless/RangeCalendar.ts"
import { MonthView } from "./Month.tsx"

export const DateRange = Headless.DateRange

export type DateRange = Headless.DateRange

export const RangeCalendar = Effect.fn("RangeCalendar")(
  function* (props: {
    readonly label: string
    readonly value: Reactive.Reactive<DateRange>
    readonly autoFocus: boolean
    readonly onChange: (given: DateRange) => Action
  }) {
    return yield* Headless.make({
      label: props.label,
      autoFocus: props.autoFocus,
      value: { value: props.value, onAsk: props.onChange },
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
