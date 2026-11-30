import { Duration, Effect, Schema } from "effect"
import { Events, Reactive, UiState, View } from "spar"
import {
  Collapsible,
  DirectionProvider,
  Drawer,
  Menubar,
  PreviewCard,
  RangeCalendar,
  Tabs,
  ToggleGroup,
} from "../src/index.ts"

const Text = ({ text }: { readonly text: string }) => <p>{text}</p>

const drawText = (text: string) => <Text text={text} />

export const Details = Effect.fn("Details")(
  function* () {
    return yield* Effect.succeed({ shut: drawText("Kept out"), shown: drawText("Seen at once") })
  },
  Effect.map((props) => (
    <main>
      <Collapsible id="one" label="More" startsOpen={false} content={props.shut} />
      <Collapsible id="two" label="Less" startsOpen={true} content={props.shown} />
    </main>
  )),
)

export const Bar = Effect.fn("Bar")(
  function* () {
    const did = yield* UiState.make("did", Schema.String, "nothing")
    const item = (label: string) => ({ label, onChoose: UiState.set(did, label) })

    return {
      did,
      menus: [
        { id: "file", title: "File", items: [item("New"), item("Open")] },
        { id: "edit", title: "Edit", items: [item("Undo")] },
        { id: "view", title: "View", items: [item("Zoom")] },
      ] as const,
    }
  },
  Effect.map((props) => (
    <main>
      <Menubar label="Document" menus={props.menus} />
      <output aria-label="Did">{props.did}</output>
    </main>
  )),
)

const drawerAt = (side: "bottom" | "left" | "right" | "top") =>
  Drawer(
    { id: `at-${side}`, title: `From the ${side}`, side },
    Effect.sync(() => drawText("Inside")),
  )

const BottomDrawer = drawerAt("bottom")

const LeftDrawer = drawerAt("left")

export const Drawers = Effect.fn("Drawers")(
  function* () {
    const open = yield* UiState.make("open", Schema.String, "")

    return {
      open: UiState.value(open),
      onBottom: UiState.set(open, "bottom"),
      onLeft: UiState.set(open, "left"),
      onClose: UiState.set(open, ""),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        <button onClick={props.onBottom}>Bottom</button>
        <button onClick={props.onLeft}>Left</button>
        {props.open === "bottom" ? <BottomDrawer onClose={props.onClose} /> : null}
        {props.open === "left" ? <LeftDrawer onClose={props.onClose} /> : null}
      </main>
    )),
  ),
)

export const Linked = Effect.fn("Linked")(
  function* () {
    const went = yield* UiState.make("went", Schema.String, "nowhere")

    return {
      went,
      content: drawText("A summary"),
      onClick: Events.prevent(UiState.set(went, "there")),
    }
  },
  Effect.map((props) => (
    <main>
      <PreviewCard
        text="The report"
        href="/report"
        content={props.content}
        openAfter={Duration.millis(30)}
        closeAfter={Duration.millis(30)}
        onClick={props.onClick}
      />
      <output aria-label="Went">{props.went}</output>
    </main>
  )),
)

export const Trip = Effect.fn("Trip")(
  function* () {
    const dates = yield* UiState.make(
      "dates",
      Schema.Struct({ start: Schema.String, end: Schema.String }),
      { start: "", end: "" },
    )
    const started = yield* UiState.make(
      "started",
      Schema.Struct({ start: Schema.String, end: Schema.String }),
      { start: "2026-11-10", end: "2026-11-11" },
    )

    return { dates, started, shown: Reactive.map(started, ({ start, end }) => `${start} ${end}`) }
  },
  Effect.map((props) => (
    <main>
      <RangeCalendar
        label="Trip"
        value={props.started}
        autoFocus={false}
        onChange={(dates) => UiState.set(props.started, dates)}
      />
      <output aria-label="Dates">{props.shown}</output>
    </main>
  )),
)

const Switches = Effect.fn("Switches")(
  function* () {
    const size = yield* UiState.make("size", Schema.Array(Schema.String), [])

    return { size, first: drawText("First"), second: drawText("Second") }
  },
  Effect.map((props) => (
    <div>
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
      <Tabs
        label="Parts"
        tabs={[
          { id: "first", title: "One", content: props.first },
          { id: "second", title: "Two", content: props.second },
          { id: "third", title: "Three", content: props.second },
        ]}
      />
    </div>
  )),
)

const drawSwitches = () => <Switches />

export const RightToLeft = DirectionProvider("rtl", Effect.sync(drawSwitches))

export const LeftToRight = DirectionProvider("ltr", Effect.sync(drawSwitches))
