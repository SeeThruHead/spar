import { Effect, Schema } from "effect"
import { Part, Reactive, UiState } from "spar"

const spare = 10

export type Shown = { readonly start: number; readonly end: number }

export const firstAt = (top: number, rowHeight: number): number =>
  Math.floor(Math.max(top, 0) / rowHeight / spare) * spare

export const shownFrom = (
  first: number,
  count: number,
  height: number,
  rowHeight: number,
): Shown => {
  const size = Math.ceil(height / rowHeight) + spare * 3
  const start = Math.max(Math.min(first - spare, count - size), 0)

  return { start, end: Math.min(start + size, count) }
}

export type Entry<A> = { readonly item: A; readonly position: number; readonly count: number }

const entriesIn = <A>(items: ReadonlyArray<A>, { start, end }: Shown): ReadonlyArray<Entry<A>> =>
  items
    .slice(start, end)
    .map((item, index) => ({ item, position: start + index + 1, count: items.length }))

const px = (length: number): string => `${length}px`

export const make = Effect.fnUntraced(function* <A>(options: {
  readonly label: string
  readonly items: Reactive.Reactive<ReadonlyArray<A>>
  readonly height: number
  readonly rowHeight: number
}) {
  const { label, items, height, rowHeight } = options
  const first = yield* UiState.make("first", Schema.Int, 0)
  const seen = yield* Reactive.zip(items, first)
  const shown = Reactive.map(seen, ([all, at]) => shownFrom(at, all.length, height, rowHeight))

  return {
    entries: Reactive.map(seen, ([all, at]) =>
      entriesIn(all, shownFrom(at, all.length, height, rowHeight)),
    ),
    region: Part.make({
      role: "region",
      "aria-label": label,
      tabIndex: 0,
      style: { blockSize: px(height) },
      onScroll: (event) => {
        const at = firstAt(event.currentTarget.scrollTop, rowHeight)

        return Effect.map(first.get, (now) => (now === at ? [] : UiState.set(first, at)))
      },
    }),
    space: Part.make({
      style: { blockSize: Reactive.map(items, (all) => px(all.length * rowHeight)) },
    }),
    list: Part.make({
      "aria-label": label,
      style: {
        transform: Reactive.map(shown, ({ start }) => `translateY(${start * rowHeight}px)`),
      },
    }),
  }
})

export const row = <A>(entry: Reactive.Reactive<Entry<A>>, rowHeight: number): Part.Part =>
  Part.make({
    "aria-posinset": Reactive.map(entry, ({ position }) => position),
    "aria-setsize": Reactive.map(entry, ({ count }) => count),
    style: { blockSize: px(rowHeight) },
  })
