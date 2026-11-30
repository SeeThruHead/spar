import { Events, Handle, Props, UiState, View } from "spar"
import type { Action, Reactive } from "spar"
import { Array, DateTime, Effect, Option, Schema } from "effect"
import {
  dayIn,
  dayNumber,
  dayTitle,
  indexIn,
  isoDay,
  monthOf,
  monthTitle,
  movedBy,
  shiftedMonth,
} from "./days.ts"
import { focusAt } from "./roving.ts"

const startingDay = (value: string): Effect.Effect<string> =>
  value === "" ? Effect.map(DateTime.now, isoDay) : Effect.succeed(value)

const dayAt = (focused: string, index: number): string => dayIn(monthOf(focused), index)

const isOutside = (focused: string, index: number): boolean =>
  monthOf(dayAt(focused, index)) !== monthOf(focused)

export const Calendar = Effect.fn("Calendar")(
  function* (props: {
    readonly label: string
    readonly value: Reactive.Reactive<string>
    readonly autoFocus: boolean
    readonly onChange: (given: string) => Action
  }) {
    const first = yield* Effect.flatMap(props.value.get, startingDay)
    const focused = yield* UiState.make("focused", Schema.String, first)
    const handles = yield* Effect.forEach(Array.range(0, 41), () => Handle.make)
    const opening = props.autoFocus ? Array.get(handles, indexIn(first)) : Option.none()

    yield* Effect.forkScoped(Effect.forEach(Option.toArray(opening), Handle.focus))
    const movedTo = (day: string) => [UiState.set(focused, day), focusAt(handles, indexIn(day))]
    const keyed = Effect.fnUntraced(function* (event: KeyboardEvent) {
      const now = yield* focused.get

      return Option.match(movedBy(event.key, now), {
        onNone: () => [],
        onSome: (day) => [Events.cancel(event), ...movedTo(day)],
      })
    })
    const pickedAt = Effect.fnUntraced(function* (index: number) {
      const now = yield* focused.get
      const day = dayAt(now, index)

      return [props.onChange(day), UiState.set(focused, day)]
    })
    const cells = Array.zip(Array.range(0, 41), handles).map(([index, handle]) => ({
      index,
      handle,
      onPick: pickedAt(index),
    }))

    return {
      label: props.label,
      value: UiState.value(props.value),
      focused: UiState.value(focused),
      weeks: Array.chunksOf(cells, 7).map((days) => ({ first: days[0].index, days })),
      onKey: keyed,
      onPrevious: UiState.update(focused, (day) => shiftedMonth(day, -1)),
      onNext: UiState.update(focused, (day) => shiftedMonth(day, 1)),
    }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-calendar" role="group" aria-label={props.label}>
        <p class="spar-calendar-head">
          <button
            type="button"
            class="spar-button spar-quiet"
            aria-label="Previous month"
            onClick={props.onPrevious}
          >
            ‹
          </button>
          <span class="spar-calendar-title" aria-live="polite">
            {monthTitle(monthOf(props.focused))}
          </span>
          <button
            type="button"
            class="spar-button spar-quiet"
            aria-label="Next month"
            onClick={props.onNext}
          >
            ›
          </button>
        </p>
        <table role="grid" aria-label={monthTitle(monthOf(props.focused))}>
          <thead>
            <tr>
              <th scope="col" abbr="Sunday">
                Su
              </th>
              <th scope="col" abbr="Monday">
                Mo
              </th>
              <th scope="col" abbr="Tuesday">
                Tu
              </th>
              <th scope="col" abbr="Wednesday">
                We
              </th>
              <th scope="col" abbr="Thursday">
                Th
              </th>
              <th scope="col" abbr="Friday">
                Fr
              </th>
              <th scope="col" abbr="Saturday">
                Sa
              </th>
            </tr>
          </thead>
          <tbody>
            {props.weeks.map((week) => (
              <tr key={week.first}>
                {week.days.map((cell) => (
                  <td
                    key={cell.index}
                    role="gridcell"
                    aria-selected={dayAt(props.focused, cell.index) === props.value}
                  >
                    <button
                      ref={cell.handle}
                      type="button"
                      class={{
                        "spar-day": true,
                        "spar-day-outside": isOutside(props.focused, cell.index),
                      }}
                      aria-label={dayTitle(dayAt(props.focused, cell.index))}
                      tabIndex={dayAt(props.focused, cell.index) === props.focused ? 0 : -1}
                      onClick={cell.onPick}
                      onKeydown={props.onKey}
                    >
                      {dayNumber(dayAt(props.focused, cell.index))}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )),
  ),
  Props.of({
    label: Schema.String,
    value: Props.Reactive(Schema.String),
    autoFocus: Schema.Boolean,
    onChange: Props.Callback(Schema.String),
  }),
)
