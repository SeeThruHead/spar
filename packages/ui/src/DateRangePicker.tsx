import { Handle, Overlay, Props, Reactive, UiState, View } from "spar"
import { Effect, pipe, Schema } from "effect"
import type { Action } from "spar"
import { dayTitle } from "./days.ts"
import { MonthView, month } from "./Month.tsx"

export const DateRange = Schema.Struct({ start: Schema.String, end: Schema.String })

export type DateRange = typeof DateRange.Type

export const ordered = (one: string, other: string): DateRange =>
  one <= other ? { start: one, end: other } : { start: other, end: one }

export const shownRange = ({ start, end }: DateRange): string =>
  start === "" ? "Pick dates" : `${dayTitle(start)} to ${dayTitle(end)}`

const RangeMonth = Effect.fn("RangeMonth")(
  function* (props: {
    readonly label: string
    readonly value: Reactive.Reactive<DateRange>
    readonly onChange: (given: DateRange) => Action
    readonly onClose: Action
  }) {
    const from = yield* UiState.make("from", Schema.String, "")
    const seen = yield* Reactive.zip(from, props.value)
    const picked = (day: string): Action =>
      Effect.map(from.get, (first) =>
        first === ""
          ? UiState.set(from, day)
          : [props.onChange(ordered(first, day)), UiState.set(from, ""), props.onClose],
      )

    return yield* month({
      label: props.label,
      several: true,
      range: Reactive.map(seen, ([first, { start, end }]) =>
        first === "" ? { from: start, to: end } : { from: first, to: first },
      ),
      autoFocus: true,
      onPick: picked,
    })
  },
  Effect.map(View.of(MonthView)),
)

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

      return { ...props, place }
    },
    Effect.map(
      View.of((props) => (
        <div
          role="dialog"
          aria-label={props.label}
          class="spar-popover spar-date-panel"
          style={props.place}
        >
          <RangeMonth
            label={props.label}
            value={View.live(props.value)}
            onChange={props.onChange}
            onClose={props.onClose}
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
