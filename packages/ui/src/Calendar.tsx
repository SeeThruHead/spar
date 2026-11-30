import { Effect, Schema } from "effect"
import { Props, View } from "spar"
import type { Action, Reactive } from "spar"
import * as Headless from "./headless/Calendar.ts"
import { MonthView } from "./Month.tsx"

export const Calendar = Effect.fn("Calendar")(
  function* (props: {
    readonly label: string
    readonly value: Reactive.Reactive<string>
    readonly autoFocus: boolean
    readonly onChange: (given: string) => Action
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
    value: Props.Reactive(Schema.String),
    autoFocus: Schema.Boolean,
    onChange: Props.Callback(Schema.String),
  }),
)
