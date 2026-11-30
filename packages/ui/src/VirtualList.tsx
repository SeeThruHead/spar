import { Effect, Schema, pipe } from "effect"
import { Props, Reactive, UiState, View } from "spar"
import type { Element } from "spar"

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

type Entry<A> = { readonly item: A; readonly position: number; readonly count: number }

const entriesIn = <A,>(items: ReadonlyArray<A>, { start, end }: Shown): ReadonlyArray<Entry<A>> =>
  items
    .slice(start, end)
    .map((item, index) => ({ item, position: start + index + 1, count: items.length }))

const px = (length: number): string => `${length}px`

const RowView = (props: {
  readonly content: Element
  readonly position: number
  readonly count: number
  readonly rowHeight: number
}) => (
  <li
    aria-posinset={props.position}
    aria-setsize={props.count}
    style={{ blockSize: px(props.rowHeight) }}
  >
    {props.content}
  </li>
)

type ListProps<A> = {
  readonly label: string
  readonly items: Reactive.Reactive<ReadonlyArray<A>>
  readonly height: number
  readonly rowHeight: number
}

export const VirtualList = <A, R = never>(options: {
  readonly item: Schema.Codec<A, unknown>
  readonly key: (item: A) => string
  readonly row: View.Mountable<{ readonly item: Reactive.Reactive<A> }, never, R>
}) =>
  Effect.fn("VirtualList")(
    function* (props: ListProps<A>) {
      const { rowHeight, height } = props
      const first = yield* UiState.make("first", Schema.Int, 0)
      const seen = yield* Reactive.zip(props.items, first)
      const shown = Reactive.map(seen, ([items, at]) =>
        shownFrom(at, items.length, height, rowHeight),
      )
      const VirtualRow = Effect.fn("VirtualRow")(
        function* (row: { readonly entry: Reactive.Reactive<Entry<A>> }) {
          return {
            rowHeight,
            content: yield* View.mount(options.row, {
              item: Reactive.map(row.entry, ({ item }) => item),
            }),
            position: Reactive.map(row.entry, ({ position }) => position),
            count: Reactive.map(row.entry, ({ count }) => count),
          }
        },
        Effect.map(View.of(RowView)),
      )

      return {
        label: props.label,
        height,
        rowHeight,
        count: Reactive.map(props.items, (items) => items.length),
        shown,
        rows: yield* pipe(
          Reactive.map(seen, ([items, at]) =>
            entriesIn(items, shownFrom(at, items.length, height, rowHeight)),
          ),
          Reactive.mapBy(
            (entry: Entry<A>) => options.key(entry.item),
            VirtualRow,
            (entry) => ({ entry }),
          ),
        ),
        onScroll: (event: { readonly currentTarget: { readonly scrollTop: number } }) => {
          const at = firstAt(event.currentTarget.scrollTop, rowHeight)

          return Effect.map(first.get, (now) => (now === at ? [] : UiState.set(first, at)))
        },
      }
    },
    Effect.map(
      View.of((props) => (
        <div
          class="spar-virtual"
          role="region"
          aria-label={props.label}
          tabIndex={0}
          style={{ blockSize: px(props.height) }}
          onScroll={props.onScroll}
        >
          <div style={{ blockSize: px(props.count * props.rowHeight) }}>
            <ul
              aria-label={props.label}
              style={{ transform: `translateY(${props.shown.start * props.rowHeight}px)` }}
            >
              {props.rows}
            </ul>
          </div>
        </div>
      )),
    ),
    Props.of({
      label: Schema.String,
      items: Props.Reactive(Schema.Array(options.item)),
      height: Schema.Finite,
      rowHeight: Schema.Finite,
    }),
  )
