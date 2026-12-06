import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import type { Bounds } from "../days.ts"
import { isWithinBounds, movedIn } from "../periods.ts"
import type { Period } from "../periods.ts"
import { Direction, facing, focusAt } from "../roving.ts"
import type { Picked } from "./picked.ts"

export type Paging = {
  readonly page?: Held.Given<string> | null
  readonly initialPage?: string
}

const periodAt = (all: ReadonlyArray<Period>, index: number): Period => Array.getUnsafe(all, index)

export const periodGrid = Effect.fnUntraced(function* (props: {
  readonly name: string
  readonly label: string
  readonly count: number
  readonly columns: number
  readonly paging: Paging
  readonly startingPage: string
  readonly periodsOf: (page: string) => ReadonlyArray<Period>
  readonly shifted: (page: string, by: number) => string
  readonly titleOf: (page: string) => string
  readonly turns: { readonly previous: string; readonly next: string }
  readonly picked: Reactive.Reactive<Picked>
  readonly several: boolean
  readonly bounds: Bounds
  readonly autoFocus: boolean
  readonly onPick: (value: string) => Action
  readonly onSeen: (value: string) => Action
}) {
  const allowed = (period: Period): boolean => isWithinBounds(period.value, props.bounds)
  const page = yield* Held.make(
    `${props.name} page`,
    Schema.String,
    props.paging.initialPage ?? props.startingPage,
    props.paging.page ?? null,
  )
  const chosen = yield* props.picked.get
  const firstPage = yield* page.get
  const opening = Math.max(
    0,
    props.periodsOf(firstPage).findIndex(({ value }) => value === chosen.first),
  )
  const focused = yield* UiState.make(`${props.name} focused`, Schema.Int, opening)
  const handles = yield* Effect.forEach(Array.range(0, props.count - 1), () => Handle.make)
  const direction = yield* Direction
  const periods = Reactive.map(page.value, props.periodsOf)
  const marked = yield* Reactive.zip(periods, props.picked)
  const isStuck = (shown: string, by: number): boolean =>
    !props.periodsOf(props.shifted(shown, by)).some(allowed)
  const turned = (by: number): Action =>
    Effect.map(page.get, (shown) => page.ask(props.shifted(shown, by), "press"))
  const keyed = (index: number) => (event: KeyboardEvent) =>
    Option.match(movedIn(facing(direction, event.key), index, props.count, props.columns), {
      onNone: (): Action => [],
      onSome: (next): Action => [
        Events.cancel(event),
        UiState.set(focused, next),
        focusAt(handles, next),
      ],
    })
  const pickedAt = (index: number): Action =>
    Effect.map(page.get, (shown) => {
      const period = periodAt(props.periodsOf(shown), index)

      return allowed(period) ? [UiState.set(focused, index), props.onPick(period.value)] : []
    })
  const seenAt = (index: number): Action =>
    Effect.map(page.get, (shown) => {
      const period = periodAt(props.periodsOf(shown), index)

      return allowed(period) ? props.onSeen(period.value) : []
    })

  yield* Effect.forkScoped(
    Effect.forEach(
      props.autoFocus ? Option.toArray(Array.get(handles, opening)) : [],
      Handle.focus,
    ),
  )

  const cells = Array.zip(Array.range(0, props.count - 1), handles).map(([index, handle]) => ({
    index,
    text: Reactive.map(periods, (all) => periodAt(all, index).text),
    cell: Part.make({
      role: "gridcell",
      "aria-selected": Reactive.map(marked, ([all, picked]) =>
        picked.has(periodAt(all, index).value),
      ),
    }),
    period: Part.make({
      ref: handle,
      type: "button",
      "aria-label": Reactive.map(periods, (all) => periodAt(all, index).title),
      "aria-disabled": Reactive.map(periods, (all) =>
        allowed(periodAt(all, index)) ? null : true,
      ),
      tabIndex: Reactive.map(focused, (now) => (now === index ? 0 : -1)),
      onClick: pickedAt(index),
      onPointerenter: seenAt(index),
      onFocus: [UiState.set(focused, index), seenAt(index)],
      onKeydown: keyed(index),
    }),
  }))
  const title = Reactive.map(page.value, props.titleOf)

  return {
    page: page.value,
    title,
    group: Part.make({ role: "group", "aria-label": props.label }),
    heading: Part.make({ "aria-live": "polite" }),
    grid: Part.make({ role: "grid", "aria-label": title, "aria-multiselectable": props.several }),
    previous: Part.make({
      type: "button",
      "aria-label": props.turns.previous,
      disabled: Reactive.map(page.value, (shown) => isStuck(shown, -1)),
      onClick: turned(-1),
    }),
    next: Part.make({
      type: "button",
      "aria-label": props.turns.next,
      disabled: Reactive.map(page.value, (shown) => isStuck(shown, 1)),
      onClick: turned(1),
    }),
    rows: Array.chunksOf(cells, props.columns).map((row) => ({ first: row[0].index, cells: row })),
  }
})

export type PeriodGrid = Effect.Success<ReturnType<typeof periodGrid>>
