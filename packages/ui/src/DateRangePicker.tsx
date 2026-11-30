import { Handle, Overlay, Props, UiState, View } from "spar"
import { Effect, pipe, Schema } from "effect"
import type { Action, Reactive } from "spar"
import { dayTitle } from "./days.ts"
import { DateRange, RangeCalendar } from "./RangeCalendar.tsx"

export const shownRange = ({ start, end }: DateRange): string =>
  start === "" ? "Pick dates" : `${dayTitle(start)} to ${dayTitle(end)}`

const Panel = pipe(
  Effect.fn("DateRangePanel")(
    function* (props: {
      readonly label: string
      readonly value: Reactive.Reactive<DateRange>
      readonly anchor: Handle.Handle
      readonly onChange: (given: DateRange) => Action
      readonly onClose: Action
    }) {
      const place = yield* Overlay.position(props.anchor)

      yield* Overlay.dismissable({ onDismiss: props.onClose, anchor: props.anchor })

      return {
        label: props.label,
        value: props.value,
        place,
        onPick: (range: DateRange) => [props.onChange(range), props.onClose],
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
          <RangeCalendar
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
      value: Props.Reactive(DateRange),
      anchor: Props.Handle,
      onChange: Props.Callback(DateRange),
      onClose: Props.Action,
    }),
  ),
  View.portal,
)

export const DateRangePicker = Effect.fn("DateRangePicker")(
  function* (props: {
    readonly label: string
    readonly name: string
    readonly value: Reactive.Reactive<DateRange>
    readonly onChange: (given: DateRange) => Action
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
          aria-label={`${props.label}: ${shownRange(props.value)}`}
          aria-haspopup="dialog"
          aria-expanded={props.open}
          onClick={props.onToggle}
        >
          {shownRange(props.value)}
        </button>
        <input type="hidden" name={`${props.name}-start`} value={props.value.start} />
        <input type="hidden" name={`${props.name}-end`} value={props.value.end} />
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
    value: Props.Reactive(DateRange),
    onChange: Props.Callback(DateRange),
  }),
)
