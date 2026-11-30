import { Effect, Schema, pipe } from "effect"
import { Part, Props, Reactive, View } from "spar"
import type { Element } from "spar"
import * as Headless from "./headless/VirtualList.ts"

const RowView = (props: { readonly part: Part.Part; readonly content: Element }) => (
  <li use={props.part}>{props.content}</li>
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
      const { entries, ...parts } = yield* Headless.make(props)
      const VirtualRow = Effect.fn("VirtualRow")(
        function* (row: { readonly entry: Reactive.Reactive<Headless.Entry<A>> }) {
          return {
            part: Headless.row(row.entry, props.rowHeight),
            content: yield* View.mount(options.row, {
              item: Reactive.map(row.entry, ({ item }) => item),
            }),
          }
        },
        Effect.map(View.of(RowView)),
      )

      return {
        parts,
        rows: yield* pipe(
          entries,
          Reactive.mapBy(
            (entry: Headless.Entry<A>) => options.key(entry.item),
            VirtualRow,
            (entry) => ({ entry }),
          ),
        ),
      }
    },
    Effect.map(
      View.of((props) => (
        <div use={props.parts.region} class="spar-virtual">
          <div use={props.parts.space}>
            <ul use={props.parts.list}>{props.rows}</ul>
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
