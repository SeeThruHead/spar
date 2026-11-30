import { Props, Reactive, View } from "spar"
import type { Action } from "spar"
import { Effect, Schema } from "effect"
import { MonthView, month } from "./Month.tsx"

export const Calendar = Effect.fn("Calendar")(
  (props: {
    readonly label: string
    readonly value: Reactive.Reactive<string>
    readonly autoFocus: boolean
    readonly onChange: (given: string) => Action
  }) =>
    month({
      label: props.label,
      several: false,
      range: Reactive.map(props.value, (day) => ({ from: day, to: day })),
      autoFocus: props.autoFocus,
      onPick: props.onChange,
      onSeen: () => [],
    }),
  Effect.map(View.of(MonthView)),
  Props.of({
    label: Schema.String,
    value: Props.Reactive(Schema.String),
    autoFocus: Schema.Boolean,
    onChange: Props.Callback(Schema.String),
  }),
)
