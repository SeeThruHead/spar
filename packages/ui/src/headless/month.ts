import { Array, DateTime, Effect, Option, Schema } from "effect"
import { Events, Handle, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import {
  clamped,
  dayIn,
  dayNumber,
  dayTitle,
  indexIn,
  isAllowed,
  isoDay,
  monthOf,
  monthTitle,
  movedBy,
  shiftedMonth,
} from "../days.ts"
import type { Bounds } from "../days.ts"
import { Direction, facing, focusAt } from "../roving.ts"

export type { Bounds } from "../days.ts"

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
  readonly bounds: Bounds
  readonly autoFocus: boolean
  readonly onPick: (day: string) => Action
  readonly onSeen: (day: string) => Action
}) {
  const kept = (day: string): string => clamped(day, props.bounds)
  const allowed = (day: string): boolean => isAllowed(day, props.bounds)
  const shifted = (day: string, by: number): string => kept(shiftedMonth(day, by))
  const isStuck = (day: string, by: number): boolean => monthOf(shifted(day, by)) === monthOf(day)
  const first = yield* Effect.flatMap(props.range.get, ({ from }) =>
    Effect.map(startingDay(from), kept),
  )
  const focused = yield* UiState.make("focused", Schema.String, first)
  const both = yield* Reactive.zip(focused, props.range)
  const handles = yield* Effect.forEach(Array.range(0, 41), () => Handle.make)
  const opening = props.autoFocus ? Array.get(handles, indexIn(first)) : Option.none()
  const direction = yield* Direction
  const movedTo = (day: string): Action => [
    UiState.set(focused, day),
    focusAt(handles, indexIn(day)),
  ]
  const keyed = Effect.fnUntraced(function* (event: KeyboardEvent) {
    const now = yield* focused.get

    return Option.match(movedBy(facing(direction, event.key), now), {
      onNone: () => [],
      onSome: (day) => [Events.cancel(event), movedTo(kept(day))],
    })
  })
  const pickedAt = (index: number): Action =>
    Effect.map(focused.get, (now): Action => {
      const day = dayAt(now, index)

      return allowed(day) ? [props.onPick(day), UiState.set(focused, day)] : []
    })
  const title = Reactive.map(focused, (day) => monthTitle(monthOf(day)))

  yield* Effect.forkScoped(Effect.forEach(Option.toArray(opening), Handle.focus))

  const cells = Array.zip(Array.range(0, 41), handles).map(([index, handle]) => {
    const onSeen = Effect.map(focused.get, (now) => {
      const day = dayAt(now, index)

      return allowed(day) ? props.onSeen(day) : []
    })
    const outside = Reactive.map(focused, (now) => isOutside(now, index))

    return {
      index,
      text: Reactive.map(focused, (now) => dayNumber(dayAt(now, index))),
      outside,
      cell: Part.make({
        role: "gridcell",
        "aria-selected": Reactive.map(both, ([now, range]) => isWithin(dayAt(now, index), range)),
      }),
      day: Part.make({
        ref: handle,
        type: "button",
        "aria-label": Reactive.map(focused, (now) => dayTitle(dayAt(now, index))),
        "aria-disabled": Reactive.map(focused, (now) => (allowed(dayAt(now, index)) ? null : true)),
        "data-outside": Reactive.map(outside, (is) => (is ? "" : null)),
        tabIndex: Reactive.map(focused, (now) => (dayAt(now, index) === now ? 0 : -1)),
        onClick: pickedAt(index),
        onPointerenter: onSeen,
        onFocus: onSeen,
        onKeydown: keyed,
      }),
    }
  })

  return {
    title: UiState.value(title),
    group: Part.make({ role: "group", "aria-label": props.label }),
    heading: Part.make({ "aria-live": "polite" }),
    grid: Part.make({
      role: "grid",
      "aria-label": title,
      "aria-multiselectable": props.several,
    }),
    previous: Part.make({
      type: "button",
      "aria-label": "Previous month",
      disabled: Reactive.map(focused, (day) => isStuck(day, -1)),
      onClick: UiState.update(focused, (day) => shifted(day, -1)),
    }),
    next: Part.make({
      type: "button",
      "aria-label": "Next month",
      disabled: Reactive.map(focused, (day) => isStuck(day, 1)),
      onClick: UiState.update(focused, (day) => shifted(day, 1)),
    }),
    weeks: Array.chunksOf(cells, 7).map((days) => ({ first: days[0].index, days })),
  }
})

export type Month = Effect.Success<ReturnType<typeof month>>
