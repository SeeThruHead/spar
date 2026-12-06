import { Array, DateTime, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive, UiState } from "spar"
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
  rowWeek,
  sameDayIn,
  shiftedMonth,
  sundayFirst,
  weekdaysOf,
} from "../days.ts"
import type { Bounds, Week } from "../days.ts"
import { Direction, facing, focusAt } from "../roving.ts"

export type { Bounds } from "../days.ts"

export type Range = { readonly from: string; readonly to: string }

const startingDay = (value: string, today: string): string => (value === "" ? today : value)

const dayAt = (focused: string, index: number, firstDay: number): string =>
  dayIn(monthOf(focused), index, firstDay)

const isOutside = (focused: string, index: number, firstDay: number): boolean =>
  monthOf(dayAt(focused, index, firstDay)) !== monthOf(focused)

export const isWithin = (day: string, { from, to }: Range): boolean => day >= from && day <= to

export type Paging = {
  readonly page?: Held.Given<string> | null
  readonly initialPage?: string
  readonly week?: Week
  readonly excluded?: (day: string) => boolean
  readonly dayLabel?: (day: string) => string
  readonly static?: boolean
}

const never = (): boolean => false

export const pagingOf = ({
  page,
  initialPage,
  week,
  excluded,
  dayLabel,
  static: isStatic,
}: Paging): Paging => ({
  ...(isStatic === undefined ? {} : { static: isStatic }),
  ...(page === undefined ? {} : { page }),
  ...(initialPage === undefined ? {} : { initialPage }),
  ...(week === undefined ? {} : { week }),
  ...(excluded === undefined ? {} : { excluded }),
  ...(dayLabel === undefined ? {} : { dayLabel }),
})

export const month = Effect.fnUntraced(function* (
  props: Paging & {
    readonly label: string
    readonly several: boolean
    readonly range: Reactive.Reactive<Range>
    readonly bounds: Bounds
    readonly autoFocus: boolean
    readonly onPick: (day: string) => Action
    readonly onSeen: (day: string) => Action
  },
) {
  const week = props.week ?? sundayFirst
  const at = (now: string, index: number): string => dayAt(now, index, week.firstDay)
  const kept = (day: string): string => clamped(day, props.bounds)
  const excluded = props.excluded ?? never
  const labelOf = props.dayLabel ?? ((day: string) => dayTitle(day, week.locale))
  const allowed = (day: string): boolean => isAllowed(day, props.bounds) && !excluded(day)
  const shifted = (day: string, by: number): string => kept(shiftedMonth(day, by))
  const isStuck = (day: string, by: number): boolean => monthOf(shifted(day, by)) === monthOf(day)
  const today = yield* Effect.map(DateTime.now, isoDay)
  const started = yield* Effect.map(props.range.get, ({ from }) => kept(startingDay(from, today)))
  const page = yield* Held.make(
    "page",
    Schema.String,
    props.initialPage ?? monthOf(started),
    props.page ?? null,
  )
  const chosen = yield* UiState.make("focused", Schema.String, started)
  const paged = yield* Reactive.zip(page.value, chosen)
  const focused = Reactive.map(paged, ([shown, day]) =>
    monthOf(day) === shown ? day : kept(sameDayIn(shown, day)),
  )
  const first = yield* focused.get
  const both = yield* Reactive.zip(focused, props.range)
  const handles = yield* Effect.forEach(Array.range(0, 41), () => Handle.make)
  const opening = props.autoFocus
    ? Array.get(handles, indexIn(first, week.firstDay))
    : Option.none()
  const direction = yield* Direction
  const turnedTo = (day: string, reason: Held.Reason): Action =>
    Effect.map(page.get, (shown) => [
      UiState.set(chosen, day),
      monthOf(day) === shown ? [] : page.ask(monthOf(day), reason),
    ])
  const movedTo = (day: string): Action => [
    turnedTo(day, "key"),
    focusAt(handles, indexIn(day, week.firstDay)),
  ]
  const keyed = Effect.fnUntraced(function* (event: KeyboardEvent) {
    const now = yield* focused.get

    return Option.match(movedBy(facing(direction, event.key), now, week.firstDay), {
      onNone: () => [],
      onSome: (day) => [Events.cancel(event), movedTo(kept(day))],
    })
  })
  const pickedAt = (index: number): Action =>
    Effect.map(focused.get, (now): Action => {
      const day = at(now, index)

      return allowed(day) ? [props.onPick(day), turnedTo(day, "choose")] : []
    })
  const focusedAt = (index: number): Action =>
    Effect.map(focused.get, (now) =>
      isOutside(now, index, week.firstDay) ? [] : UiState.set(chosen, at(now, index)),
    )
  const turned = (by: number): Action =>
    Effect.map(focused.get, (day) => turnedTo(shifted(day, by), "press"))
  const title = Reactive.map(focused, (day) => monthTitle(monthOf(day), week.locale))

  yield* Effect.forkScoped(Effect.forEach(Option.toArray(opening), Handle.focus))

  const cells = Array.zip(Array.range(0, 41), handles).map(([index, handle]) => {
    const onSeen = Effect.map(focused.get, (now) => {
      const day = at(now, index)

      return allowed(day) ? props.onSeen(day) : []
    })
    const outside = Reactive.map(focused, (now) => isOutside(now, index, week.firstDay))

    return {
      index,
      text: Reactive.map(focused, (now) => dayNumber(at(now, index))),
      date: Reactive.map(focused, (now) => at(now, index)),
      isToday: Reactive.map(focused, (now) => at(now, index) === today),
      outside,
      cell: Part.make({
        role: "gridcell",
        "aria-selected": Reactive.map(both, ([now, range]) => isWithin(at(now, index), range)),
      }),
      day: Part.make({
        ref: handle,
        type: "button",
        "aria-label": Reactive.map(focused, (now) => labelOf(at(now, index))),
        "aria-disabled": Reactive.map(focused, (now) => (allowed(at(now, index)) ? null : true)),
        "data-outside": Reactive.map(outside, (is) => (is ? "" : null)),
        onPointerenter: onSeen,
        ...(props.static === true
          ? { tabIndex: -1, onFocus: onSeen }
          : {
              tabIndex: Reactive.map(focused, (now) => (at(now, index) === now ? 0 : -1)),
              onClick: pickedAt(index),
              onFocus: [onSeen, focusedAt(index)],
              onKeydown: keyed,
            }),
      }),
    }
  })

  return {
    page: page.value,
    turn: page.ask,
    title,
    weekdays: weekdaysOf(week),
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
      onClick: turned(-1),
    }),
    next: Part.make({
      type: "button",
      "aria-label": "Next month",
      disabled: Reactive.map(focused, (day) => isStuck(day, 1)),
      onClick: turned(1),
    }),
    weeks: Array.chunksOf(cells, 7).map((days) => ({
      first: days[0].index,
      number: Reactive.map(focused, (now) => rowWeek(at(now, days[0].index), week.firstDay)),
      days,
    })),
  }
})

export type Month = Effect.Success<ReturnType<typeof month>>
