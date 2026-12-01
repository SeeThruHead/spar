import { Effect, pipe, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Action, Reactive } from "spar"
import { Calendar } from "./Calendar.tsx"
import * as Headless from "./headless/DatePicker.ts"
import { Dates } from "./headless/Dates.ts"

const Panel = pipe(
  Effect.fn("DatePickerPanel")(
    function* ({ picker }: { readonly picker: Headless.DatePicker }) {
      const popup = yield* Headless.popup(picker)
      const { value, onAsk } = picker.day

      return {
        popup,
        label: picker.label,
        dates: picker.dates,
        value,
        onPick: (next: string) => onAsk(next, "choose"),
      }
    },
    Effect.map(
      View.of((props) => (
        <div use={props.popup} class="spar-popover spar-date-panel">
          <Calendar
            label={props.label}
            value={View.live(props.value)}
            autoFocus={true}
            dates={props.dates}
            onChange={props.onPick}
          />
        </div>
      )),
    ),
    Props.of({ picker: Headless.DatePicker }),
  ),
  View.portal,
)

export const DatePicker = Effect.fn("DatePicker")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly value: Reactive.Reactive<string>
    readonly onChange: (given: string) => Action
    readonly dates?: Dates
    readonly open?: Held.Given<boolean>
  }) {
    const picker = yield* Headless.make({
      label: props.label,
      name: props.name,
      value: { value: props.value, onAsk: props.onChange },
      dates: props.dates ?? {},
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
        <input use={props.picker.field} />
        {props.open ? <Panel picker={props.picker} /> : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    value: Props.Reactive(Schema.String),
    onChange: Props.Callback(Schema.String),
    dates: Schema.optionalKey(Dates),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
