import { Handle, Overlay, Props, Reactive, UiState, View } from "spar"
import { Effect, pipe, Schema } from "effect"
import type { Action } from "spar"
import { Calendar } from "./Calendar.ts"
import { DatePickerPanelView, DatePickerView } from "./DatePickerView.tsx"
import { dayTitle } from "./days.ts"

const Panel = pipe(
  Effect.fn("DatePickerPanel")(
    function* (props: {
      readonly label: string
      readonly value: Reactive.Reactive<string>
      readonly anchor: Handle.Handle
      readonly onChange: (given: string) => Action
      readonly onClose: Action
    }) {
      const place = yield* Overlay.position(props.anchor)

      yield* Overlay.dismissable({ onDismiss: props.onClose, anchor: props.anchor })

      return {
        label: props.label,
        place,
        calendar: yield* View.mount(Calendar, {
          label: props.label,
          value: props.value,
          autoFocus: true,
          onChange: (day) => [props.onChange(day), props.onClose],
        }),
      }
    },
    Effect.map(DatePickerPanelView),
    Props.of({
      label: Schema.String,
      value: Props.Reactive(Schema.String),
      anchor: Props.Handle,
      onChange: Props.Callback(Schema.String),
      onClose: Props.Action,
    }),
  ),
  View.portal,
)

export const shownDay = (value: string): string => (value === "" ? "Pick a date" : dayTitle(value))

export const DatePicker = Effect.fn("DatePicker")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly value: Reactive.Reactive<string>
    readonly onChange: (given: string) => Action
  }) {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const trigger = yield* Handle.make
    const panel = yield* pipe(
      open,
      Reactive.when(Panel, {
        label: props.label,
        value: props.value,
        anchor: trigger,
        onChange: props.onChange,
        onClose: [UiState.set(open, false), Handle.focus(trigger)],
      }),
    )

    return {
      label: props.label,
      name: props.name,
      value: props.value,
      shown: Reactive.map(props.value, shownDay),
      named: Reactive.map(props.value, (value) => `${props.label}: ${shownDay(value)}`),
      trigger,
      open,
      onToggle: UiState.update(open, (shown) => !shown),
      panel,
    }
  },
  Effect.map(DatePickerView),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    value: Props.Reactive(Schema.String),
    onChange: Props.Callback(Schema.String),
  }),
)
