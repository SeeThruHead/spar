import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import { DateRangePicker, FileDrop, Table, VirtualList } from "@spar/ui"

const Person = Schema.Struct({ id: Schema.Int, name: Schema.String })

type Person = typeof Person.Type

const PersonRow = ({ item }: { readonly item: Person }) => <span>{item.name}</span>

const PersonList = VirtualList({
  item: Person,
  key: (person: Person) => String(person.id),
  row: View.of(PersonRow),
})

const people: ReadonlyArray<Person> = Array.from({ length: 10_000 }, (_, id) => ({
  id,
  name: `Person ${id + 1}`,
}))

export const VirtualListStory = () => (
  <section>
    <h1>Virtual list</h1>
    <p>Ten thousand rows, drawn as they are scrolled to.</p>
    <PersonList label="People" items={Reactive.succeed(people)} height={320} rowHeight={44} />
  </section>
)

const fruit = [
  { id: "pears", cells: { name: "Pears", count: "10" } },
  { id: "apples", cells: { name: "Apples", count: "9" } },
  { id: "figs", cells: { name: "Figs", count: "120" } },
]

export const TableStory = () => (
  <section>
    <h1>Table</h1>
    <Table
      label="Stock"
      columns={[
        { id: "name", title: "Name", kind: "text" },
        { id: "count", title: "Count", kind: "number" },
      ]}
      rows={Reactive.succeed(fruit)}
      empty="Nothing in stock"
    />
  </section>
)

export const FileDropStory = Effect.fn("FileDropStory")(
  function* () {
    const names = yield* UiState.make("names", Schema.String, "nothing yet")

    return {
      names,
      onFiles: (files: ReadonlyArray<File>) =>
        UiState.set(names, files.map((file) => file.name).join(", ")),
    }
  },
  Effect.map((props) => (
    <section>
      <h1>File drop</h1>
      <FileDrop
        id="pictures"
        label="Pictures"
        hint="Drop them here, or choose them"
        accept="image/*"
        several={true}
        onFiles={props.onFiles}
      />
      <p>
        Taken: <output aria-label="Taken">{props.names}</output>
      </p>
    </section>
  )),
)

export const DateRangePickerStory = Effect.fn("DateRangePickerStory")(
  function* () {
    const dates = yield* UiState.make(
      "dates",
      Schema.Struct({ start: Schema.String, end: Schema.String }),
      { start: "2026-11-10", end: "2026-11-12" },
    )

    return { dates, shown: Reactive.map(dates, ({ start, end }) => `${start} to ${end}`) }
  },
  Effect.map((props) => (
    <section>
      <h1>Date range picker</h1>
      <DateRangePicker
        label="Stay"
        name="stay"
        value={props.dates}
        onChange={(dates) => UiState.set(props.dates, dates)}
      />
      <p>
        Dates: <output aria-label="Dates">{props.shown}</output>
      </p>
    </section>
  )),
)
