import { Events, Handle, UiState } from "spar"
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
import { Direction, facing, focusAt } from "./roving.ts"

export type Range = { readonly from: string; readonly to: string }

const startingDay = (value: string): Effect.Effect<string> =>
  value === "" ? Effect.map(DateTime.now, isoDay) : Effect.succeed(value)

const dayAt = (focused: string, index: number): string => dayIn(monthOf(focused), index)

const isOutside = (focused: string, index: number): boolean =>
  monthOf(dayAt(focused, index)) !== monthOf(focused)

export const isWithin = (day: string, { from, to }: Range): boolean => day >= from && day <= to

export const month = Effect.fnUntraced(function* (props: {
  readonly label: string
  readonly several: boolean
  readonly range: Reactive.Reactive<Range>
  readonly autoFocus: boolean
  readonly onPick: (day: string) => Action
  readonly onSeen: (day: string) => Action
}) {
  const first = yield* Effect.flatMap(props.range.get, ({ from }) => startingDay(from))
  const focused = yield* UiState.make("focused", Schema.String, first)
  const handles = yield* Effect.forEach(Array.range(0, 41), () => Handle.make)
  const opening = props.autoFocus ? Array.get(handles, indexIn(first)) : Option.none()

  yield* Effect.forkScoped(Effect.forEach(Option.toArray(opening), Handle.focus))
  const movedTo = (day: string) => [UiState.set(focused, day), focusAt(handles, indexIn(day))]
  const direction = yield* Direction
  const keyed = Effect.fnUntraced(function* (event: KeyboardEvent) {
    const now = yield* focused.get

    return Option.match(movedBy(facing(direction, event.key), now), {
      onNone: () => [],
      onSome: (day) => [Events.cancel(event), ...movedTo(day)],
    })
  })
  const pickedAt = Effect.fnUntraced(function* (index: number) {
    const now = yield* focused.get
    const day = dayAt(now, index)

    return [props.onPick(day), UiState.set(focused, day)]
  })
  const seenAt = (index: number) =>
    Effect.map(focused.get, (now) => props.onSeen(dayAt(now, index)))
  const cells = Array.zip(Array.range(0, 41), handles).map(([index, handle]) => ({
    index,
    handle,
    onPick: pickedAt(index),
    onSeen: seenAt(index),
  }))

  return {
    label: props.label,
    several: props.several,
    range: UiState.value(props.range),
    focused: UiState.value(focused),
    weeks: Array.chunksOf(cells, 7).map((days) => ({ first: days[0].index, days })),
    onKey: keyed,
    onPrevious: UiState.update(focused, (day) => shiftedMonth(day, -1)),
    onNext: UiState.update(focused, (day) => shiftedMonth(day, 1)),
  }
})

type Cell = {
  readonly index: number
  readonly handle: Handle.Handle
  readonly onPick: Action
  readonly onSeen: Action
}

type Week = { readonly first: number; readonly days: ReadonlyArray<Cell> }

export const MonthView = (props: {
  readonly label: string
  readonly several: boolean
  readonly range: Range
  readonly focused: string
  readonly weeks: ReadonlyArray<Week>
  readonly onKey: (event: KeyboardEvent) => Action
  readonly onPrevious: Action
  readonly onNext: Action
}) => (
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
    <table
      role="grid"
      aria-label={monthTitle(monthOf(props.focused))}
      aria-multiselectable={props.several}
    >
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
                aria-selected={isWithin(dayAt(props.focused, cell.index), props.range)}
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
                  onPointerenter={cell.onSeen}
                  onFocus={cell.onSeen}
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
)
