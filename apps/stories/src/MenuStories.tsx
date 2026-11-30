import { Effect, Schema } from "effect"
import { Events, Form, Reactive, UiState } from "spar"
import { ContextMenu, NavigationMenu, NumberField, ScrollArea, Toolbar } from "@spar/ui"
import { TextView } from "./StoryViews.tsx"

const drawText = (text: string) => <TextView text={text} />

export const ContextMenuStory = Effect.fn("ContextMenuStory")(
  function* () {
    const did = yield* UiState.make("did", Schema.String, "nothing")

    return {
      did,
      content: drawText("Right click here, or focus this and press Shift and F10."),
      items: ["Open", "Rename", "Delete"].map((label) => ({
        label,
        onChoose: UiState.set(did, label),
      })),
    }
  },
  Effect.map((props) => (
    <section>
      <h1>Context menu</h1>
      <ContextMenu label="File actions" items={props.items} content={props.content} />
      <p>
        Last choice: <output aria-label="Last choice">{props.did}</output>
      </p>
    </section>
  )),
)

export const NavigationMenuStory = Effect.fn("NavigationMenuStory")(
  function* () {
    const went = yield* UiState.make("went", Schema.String, "nowhere")
    const link = (title: string) => ({
      title,
      href: `#${title.toLowerCase()}`,
      onClick: Events.prevent(UiState.set(went, title)),
    })

    return { went, guides: link("Guides"), api: link("Reference"), blog: link("Blog") }
  },
  Effect.map((props) => (
    <section>
      <h1>Navigation menu</h1>
      <NavigationMenu
        label="Site"
        entries={[
          { id: "docs", title: "Docs", links: [props.guides, props.api] },
          { id: "more", title: "More", links: [props.blog] },
        ]}
      />
      <p>
        Last followed: <output aria-label="Last followed">{props.went}</output>
      </p>
    </section>
  )),
)

export const ToolbarStory = Effect.fn("ToolbarStory")(
  function* () {
    const bold = yield* UiState.make("bold", Schema.Boolean, false)
    const did = yield* UiState.make("did", Schema.String, "nothing")

    return {
      bold,
      did,
      onBold: UiState.update(bold, (now) => !now),
      onUndo: UiState.set(did, "Undo"),
      onRedo: UiState.set(did, "Redo"),
    }
  },
  Effect.map((props) => (
    <section>
      <h1>Toolbar</h1>
      <Toolbar
        label="Text"
        groups={[
          [{ id: "bold", label: "Bold", pressed: props.bold, onPress: props.onBold }],
          [
            { id: "undo", label: "Undo", pressed: null, onPress: props.onUndo },
            { id: "redo", label: "Redo", pressed: null, onPress: props.onRedo },
          ],
        ]}
      />
      <p>
        Last used: <output aria-label="Last used">{props.did}</output>
      </p>
    </section>
  )),
)

export const ScrollAreaStory = Effect.fn("ScrollAreaStory")(
  function* () {
    return yield* Effect.succeed({
      content: drawText("A note that is longer than the place it is shown in. ".repeat(40)),
    })
  },
  Effect.map((props) => (
    <section>
      <h1>Scroll area</h1>
      <ScrollArea label="Notes" maxHeight="10rem" content={props.content} />
    </section>
  )),
)

const Order = Schema.Struct({ seats: Schema.String })

export const NumberFieldStory = Effect.fn("NumberFieldStory")(
  function* () {
    const form = yield* Form.make(Order, { seats: "2" })
    const seats = form.field("seats")

    return { seats, shown: Reactive.map(seats.value, (now) => `${now} seats`) }
  },
  Effect.map((props) => (
    <section>
      <h1>Number field</h1>
      <NumberField id="seats" label="Seats" min={1} max={12} step={1} field={props.seats} />
      <p>
        Ordered: <output aria-label="Ordered">{props.shown}</output>
      </p>
    </section>
  )),
)
