import { Handle, Overlay, Props, UiState, View } from "spar"
import { Effect, pipe, Schema } from "effect"
import type { Action, Reactive } from "spar"
import { Calendar } from "./Calendar.tsx"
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
        value: props.value,
        place,
        onPick: (day: string) => [props.onChange(day), props.onClose],
      }
    },
    Effect.map(
      View.of((props) => (
        <div
          role="dialog"
          aria-label={props.label}
          class="spar-popover spar-date-panel"
          style={props.place}
        >
          <Calendar
            label={props.label}
            value={View.live(props.value)}
            autoFocus={true}
            onChange={props.onPick}
          />
        </div>
      )),
    ),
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

    return {
      ...props,
      value: UiState.value(props.value),
      trigger,
      open: UiState.value(open),
      onToggle: UiState.update(open, (shown) => !shown),
      onClose: [UiState.set(open, false), Handle.focus(trigger)],
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-anchor">
        <span class="spar-date-label" aria-hidden="true">
          {props.label}
        </span>{" "}
        <button
          ref={props.trigger}
          type="button"
          class="spar-button spar-quiet"
          aria-label={`${props.label}: ${shownDay(props.value)}`}
          aria-haspopup="dialog"
          aria-expanded={props.open}
          onClick={props.onToggle}
        >
          {shownDay(props.value)}
        </button>
        <input type="hidden" name={props.name} value={props.value} />
        {props.open ? (
          <Panel
            label={props.label}
            value={View.live(props.value)}
            anchor={props.trigger}
            onChange={props.onChange}
            onClose={props.onClose}
          />
        ) : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    name: Schema.String,
    value: Props.Reactive(Schema.String),
    onChange: Props.Callback(Schema.String),
  }),
)
