import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import { DateRangePicker, FileDrop, Table, VirtualList } from "../src/index.ts"

const Place = Schema.Struct({ id: Schema.Int, name: Schema.String })

type Place = typeof Place.Type

export const placesUpTo = (count: number): ReadonlyArray<Place> =>
  Array.from({ length: count }, (_, id) => ({ id, name: `Place ${id + 1}` }))

const PlaceRow = ({ item }: { readonly item: Place }) => <span>{item.name}</span>

const PlaceList = VirtualList({
  item: Place,
  key: (place: Place) => String(place.id),
  row: View.of(PlaceRow),
})

export const Places = Effect.fn("Places")(
  function* () {
    const count = yield* UiState.make("count", Schema.Int, 1000)

    return {
      items: Reactive.map(count, placesUpTo),
      onFew: UiState.set(count, 3),
      onNone: UiState.set(count, 0),
    }
  },
  Effect.map((props) => (
    <main>
      <PlaceList label="Places" items={props.items} height={200} rowHeight={20} />
      <button onClick={props.onFew}>Few</button>
      <button onClick={props.onNone}>None</button>
    </main>
  )),
)

export const Stock = Effect.fn("Stock")(
  function* () {
    const empty = yield* UiState.make("empty", Schema.Boolean, false)
    const all = [
      { id: "p", cells: { name: "Pears", count: "10" } },
      { id: "a", cells: { name: "apples", count: "9" } },
      { id: "f", cells: { name: "Figs" } },
    ]

    return {
      rows: Reactive.map(empty, (now) => (now ? [] : all)),
      onClear: UiState.set(empty, true),
    }
  },
  Effect.map((props) => (
    <main>
      <Table
        label="Stock"
        columns={[
          { id: "name", title: "Name", kind: "text" },
          { id: "count", title: "Count", kind: "number" },
        ]}
        rows={props.rows}
        empty="Nothing in stock"
      />
      <button onClick={props.onClear}>Clear</button>
    </main>
  )),
)

const droppedOn = Effect.fnUntraced(function* () {
  const names = yield* UiState.make("names", Schema.String, "nothing")

  return {
    names,
    onFiles: (files: ReadonlyArray<File>) =>
      UiState.set(names, files.map((file) => file.name).join(", ")),
  }
})

export const Upload = Effect.fn("Upload")(
  function* () {
    return yield* droppedOn()
  },
  Effect.map((props) => (
    <main>
      <FileDrop
        id="photos"
        label="Photos"
        hint="Drop pictures here"
        accept="image/*, .pdf"
        several={true}
        onFiles={props.onFiles}
      />
      <output aria-label="Given">{props.names}</output>
    </main>
  )),
)

export const UploadOne = Effect.fn("UploadOne")(
  function* () {
    return yield* droppedOn()
  },
  Effect.map((props) => (
    <main>
      <FileDrop
        id="one"
        label="One"
        hint="Any one file"
        accept=""
        several={false}
        onFiles={props.onFiles}
      />
      <output aria-label="Given">{props.names}</output>
    </main>
  )),
)

export const Stay = Effect.fn("Stay")(
  function* () {
    const dates = yield* UiState.make(
      "dates",
      Schema.Struct({ start: Schema.String, end: Schema.String }),
      { start: "2026-11-10", end: "2026-11-12" },
    )

    return { dates, shown: Reactive.map(dates, ({ start, end }) => `${start} ${end}`) }
  },
  Effect.map((props) => (
    <main>
      <DateRangePicker
        label="Stay"
        name="stay"
        value={props.dates}
        onChange={(dates) => UiState.set(props.dates, dates)}
      />
      <output aria-label="Dates">{props.shown}</output>
    </main>
  )),
)
