import { Array, DateTime, Effect, Option, Schema } from "effect"
import { Events, Handle, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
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
  weekdays,
} from "../days.ts"
import { Direction, facing, focusAt } from "../roving.ts"
import { clamped, isFirstMonth, isLastMonth, isOff } from "./Dates.ts"
import type { Settled } from "./Dates.ts"

export type Range = { readonly from: string; readonly to: string }

const today = Effect.gen(function* () {
  const zone = yield* Effect.serviceOption(DateTime.CurrentTimeZone)
  const now = yield* DateTime.now

  return isoDay(now, Option.getOrElse(zone, DateTime.zoneMakeLocal))
})

const startingDay = (value: string): Effect.Effect<string> =>
  value === "" ? today : Effect.succeed(value)

export const isWithin = (day: string, { from, to }: Range): boolean => day >= from && day <= to

export const month = Effect.fnUntraced(function* (props: {
  readonly label: string
  readonly several: boolean
  readonly dates: Settled
  readonly range: Reactive.Reactive<Range>
  readonly autoFocus: boolean
  readonly onPick: (day: string) => Action
  readonly onSeen: (day: string) => Action
}) {
  const { dates } = props
  const { locale, weekStart, words } = dates
  const dayAt = (focused: string, index: number): string =>
    dayIn(monthOf(focused), index, weekStart)
  const isOutside = (focused: string, index: number): boolean =>
    monthOf(dayAt(focused, index)) !== monthOf(focused)
  const start = yield* Effect.flatMap(props.range.get, ({ from }) => startingDay(from))
  const first = clamped(start, dates)
  const focused = yield* UiState.make("focused", Schema.String, first)
  const both = yield* Reactive.zip(focused, props.range)
  const handles = yield* Effect.forEach(Array.range(0, 41), () => Handle.make)
  const opening = props.autoFocus ? Array.get(handles, indexIn(first, weekStart)) : Option.none()
  const direction = yield* Direction
  const movedTo = (moved: string): Action => {
    const day = clamped(moved, dates)

    return [UiState.set(focused, day), focusAt(handles, indexIn(day, weekStart))]
  }
  const keyed = Effect.fnUntraced(function* (event: KeyboardEvent) {
    const now = yield* focused.get

    return Option.match(movedBy(facing(direction, event.key), now, weekStart), {
      onNone: () => [],
      onSome: (day) => [Events.cancel(event), movedTo(day)],
    })
  })
  const pickedAt = (index: number): Action =>
    Effect.map(focused.get, (now): Action => {
      const day = dayAt(now, index)

      return isOff(day, dates) ? [] : [props.onPick(day), UiState.set(focused, day)]
    })
  const step = (label: string, by: number, isLast: (day: string, set: typeof dates) => boolean) =>
    Part.make({
      type: "button",
      "aria-label": label,
      "aria-disabled": Reactive.map(focused, (now) => (isLast(now, dates) ? true : null)),
      onClick: UiState.update(focused, (day) =>
        isLast(day, dates) ? day : clamped(shiftedMonth(day, by), dates),
      ),
    })
  const title = Reactive.map(focused, (day) => monthTitle(monthOf(day), locale))

  yield* Effect.forkScoped(Effect.forEach(Option.toArray(opening), Handle.focus))

  const cells = Array.zip(Array.range(0, 41), handles).map(([index, handle]) => {
    const onSeen = Effect.map(focused.get, (now) => props.onSeen(dayAt(now, index)))
    const outside = Reactive.map(focused, (now) => isOutside(now, index))

    return {
      index,
      text: Reactive.map(focused, (now) => dayNumber(dayAt(now, index), locale)),
      outside,
      cell: Part.make({
        role: "gridcell",
        "aria-selected": Reactive.map(both, ([now, range]) => isWithin(dayAt(now, index), range)),
      }),
      day: Part.make({
        ref: handle,
        type: "button",
        "aria-label": Reactive.map(focused, (now) => dayTitle(dayAt(now, index), locale)),
        "aria-disabled": Reactive.map(focused, (now) =>
          isOff(dayAt(now, index), dates) ? true : null,
        ),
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
    previous: step(words.previous, -1, isFirstMonth),
    next: step(words.next, 1, isLastMonth),
    weekdays: weekdays(locale, weekStart),
    weeks: Array.chunksOf(cells, 7).map((days) => ({ first: days[0].index, days })),
  }
})

export type Month = Effect.Success<ReturnType<typeof month>>
