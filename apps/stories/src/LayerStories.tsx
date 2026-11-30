import { Duration, Effect, Schema } from "effect"
import { Events, Reactive, UiState, View } from "spar"
import {
  Collapsible,
  DirectionProvider,
  Drawer,
  Menubar,
  PreviewCard,
  RangeCalendar,
  ToggleGroup,
} from "@spar/ui"
import { TextView } from "./StoryViews.tsx"

const drawText = (text: string) => <TextView text={text} />

export const CollapsibleStory = Effect.fn("CollapsibleStory")(
  function* () {
    return yield* Effect.succeed({ content: drawText("Orders leave the warehouse every weekday.") })
  },
  Effect.map((props) => (
    <section>
      <h1>Collapsible</h1>
      <Collapsible
        id="shipping"
        label="When does it ship?"
        startsOpen={false}
        content={props.content}
      />
    </section>
  )),
)

export const MenubarStory = Effect.fn("MenubarStory")(
  function* () {
    const did = yield* UiState.make("did", Schema.String, "nothing")
    const item = (label: string) => ({ label, onChoose: UiState.set(did, label) })

    return {
      did,
      file: [item("New"), item("Open")],
      edit: [item("Undo"), item("Redo")],
    }
  },
  Effect.map((props) => (
    <section>
      <h1>Menubar</h1>
      <Menubar
        label="Document"
        menus={[
          { id: "file", title: "File", items: props.file },
          { id: "edit", title: "Edit", items: props.edit },
        ]}
      />
      <p>
        Last choice: <output aria-label="Last choice">{props.did}</output>
      </p>
    </section>
  )),
)

const FiltersDrawer = Drawer(
  { id: "filters", title: "Filters", side: "bottom" },
  Effect.sync(() => drawText("Pull the heading down to close this.")),
)

export const DrawerStory = Effect.fn("DrawerStory")(
  function* () {
    const open = yield* UiState.make("open", Schema.Boolean, false)

    return {
      open: UiState.value(open),
      onOpen: UiState.set(open, true),
      onClose: UiState.set(open, false),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Drawer</h1>
        <button type="button" class="spar-button" onClick={props.onOpen}>
          Show filters
        </button>
        {props.open ? <FiltersDrawer onClose={props.onClose} /> : null}
      </section>
    )),
  ),
)

export const PreviewCardStory = Effect.fn("PreviewCardStory")(
  function* () {
    return yield* Effect.succeed({
      content: drawText("Forty pages on how the kit is tested, last changed in November."),
      onClick: Events.prevent([]),
    })
  },
  Effect.map((props) => (
    <section>
      <h1>Preview card</h1>
      <p>
        <PreviewCard
          text="The testing report"
          href="#report"
          content={props.content}
          openAfter={Duration.millis(200)}
          closeAfter={Duration.millis(200)}
          onClick={props.onClick}
        />
      </p>
    </section>
  )),
)

export const RangeCalendarStory = Effect.fn("RangeCalendarStory")(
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
      <h1>Range calendar</h1>
      <RangeCalendar
        label="Stay"
        value={props.dates}
        autoFocus={false}
        onChange={(dates) => UiState.set(props.dates, dates)}
      />
      <p>
        Dates: <output aria-label="Dates">{props.shown}</output>
      </p>
    </section>
  )),
)

const Sizes = Effect.fn("Sizes")(
  function* () {
    const size = yield* UiState.make("size", Schema.Array(Schema.String), [])

    return { size }
  },
  Effect.map((props) => (
    <ToggleGroup
      label="Size"
      several={false}
      choices={[
        { value: "s", label: "Small" },
        { value: "m", label: "Medium" },
        { value: "l", label: "Large" },
      ]}
      value={props.size}
      onChange={(size) => UiState.set(props.size, size)}
    />
  )),
)

const drawSizes = () => <Sizes />

const RightToLeft = DirectionProvider("rtl", Effect.sync(drawSizes))

export const DirectionStory = () => (
  <section>
    <h1>Direction</h1>
    <RightToLeft />
  </section>
)
