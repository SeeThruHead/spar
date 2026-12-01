import { Effect, Schema } from "effect"
import { Props, View } from "spar"
import type { Action, Reactive } from "spar"
import * as Headless from "./headless/Calendar.ts"
import { Dates } from "./headless/Dates.ts"
import { MonthView } from "./Month.tsx"

export const Calendar = Effect.fn("Calendar")(
  function* (props: {
    readonly label: string
    readonly value: Reactive.Reactive<string>
    readonly autoFocus: boolean
    readonly dates?: Dates
    readonly onChange: (given: string) => Action
  }) {
    return yield* Headless.make({
      label: props.label,
      autoFocus: props.autoFocus,
      dates: props.dates ?? {},
      value: { value: props.value, onAsk: props.onChange },
    })
  },
  Effect.map(View.of(MonthView)),
  Props.of({
    label: Schema.String,
    value: Props.Reactive(Schema.String),
    autoFocus: Schema.Boolean,
    dates: Schema.optionalKey(Dates),
    onChange: Props.Callback(Schema.String),
  }),
)
