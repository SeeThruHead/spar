import { Effect, pipe, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Action, Reactive } from "spar"
import * as Headless from "./headless/DateRangePicker.ts"
import { DateRange, RangeCalendar } from "./RangeCalendar.tsx"

const Panel = pipe(
  Effect.fn("DateRangePanel")(
    function* ({ picker }: { readonly picker: Headless.DateRangePicker }) {
      const popup = yield* Headless.popup(picker)
      const { value, onAsk } = picker.days

      return {
        popup,
        label: picker.label,
        value,
        onPick: (next: DateRange) => onAsk(next, "choose"),
      }
    },
    Effect.map(
      View.of((props) => (
        <div use={props.popup} class="spar-popover spar-date-panel">
          <RangeCalendar
            label={props.label}
            value={View.live(props.value)}
            autoFocus={true}
            onChange={props.onPick}
          />
        </div>
      )),
    ),
    Props.of({ picker: Headless.DateRangePicker }),
  ),
  View.portal,
)

export const DateRangePicker = Effect.fn("DateRangePicker")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly value: Reactive.Reactive<DateRange>
    readonly onChange: (given: DateRange) => Action
    readonly open?: Held.Given<boolean>
  }) {
    const picker = yield* Headless.make({
      label: props.label,
      name: props.name,
      placeholder: "Pick dates",
      value: { value: props.value, onAsk: props.onChange },
      open: props.open ?? null,
    })

    return { label: props.label, picker, open: picker.open }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <span class="spar-date-label" aria-hidden="true">
          {props.label}
        </span>{" "}
        <button use={props.picker.trigger} class="spar-button spar-quiet">
          {props.picker.text}
        </button>
        <input use={props.picker.start} />
        <input use={props.picker.end} />
        {props.open ? <Panel picker={props.picker} /> : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    value: Props.Reactive(DateRange),
    onChange: Props.Callback(DateRange),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
