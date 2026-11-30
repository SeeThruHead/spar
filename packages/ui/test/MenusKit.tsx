import { Effect, Schema } from "effect"
import { Events, Form, Reactive, UiState } from "spar"
import { ContextMenu, NavigationMenu, NumberField, ScrollArea, Toolbar } from "../src/index.ts"

const Text = ({ text }: { readonly text: string }) => <p>{text}</p>

const drawText = (text: string) => <Text text={text} />

export const Files = Effect.fn("Files")(
  function* () {
    const did = yield* UiState.make("did", Schema.String, "nothing")

    return {
      did,
      content: drawText("report.txt"),
      items: ["Open", "Rename"].map((label) => ({ label, onChoose: UiState.set(did, label) })),
    }
  },
  Effect.map((props) => (
    <main>
      <ContextMenu label="File" items={props.items} content={props.content} />
      <output aria-label="Did">{props.did}</output>
    </main>
  )),
)

export const SiteNav = Effect.fn("SiteNav")(
  function* () {
    const went = yield* UiState.make("went", Schema.String, "nowhere")
    const link = (title: string) => ({
      title,
      href: `/${title.toLowerCase()}`,
      onClick: Events.prevent(UiState.set(went, title)),
    })

    return { went, guides: link("Guides"), api: link("Api"), blog: link("Blog") }
  },
  Effect.map((props) => (
    <main>
      <NavigationMenu
        label="Site"
        entries={[
          { id: "docs", title: "Docs", links: [props.guides, props.api] },
          { id: "more", title: "More", links: [props.blog] },
        ]}
      />
      <output aria-label="Went">{props.went}</output>
    </main>
  )),
)

export const Editor = Effect.fn("Editor")(
  function* () {
    const bold = yield* UiState.make("bold", Schema.Boolean, false)
    const did = yield* UiState.make("did", Schema.String, "nothing")

    return {
      did,
      bold,
      onBold: UiState.update(bold, (now) => !now),
      onUndo: UiState.set(did, "undone"),
      onRedo: UiState.set(did, "redone"),
    }
  },
  Effect.map((props) => (
    <main>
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
      <output aria-label="Did">{props.did}</output>
    </main>
  )),
)

export const Notes = Effect.fn("Notes")(
  function* () {
    return yield* Effect.succeed({ content: drawText("A long note") })
  },
  Effect.map((props) => <ScrollArea label="Notes" maxHeight="10rem" content={props.content} />),
)

const Order = Schema.Struct({
  seats: Schema.String.check(Schema.makeFilter((seats) => seats !== "13" || "Not thirteen")),
})

export const Seats = Effect.fn("Seats")(
  function* () {
    const form = yield* Form.make(Order, { seats: "2" })
    const seats = form.field("seats")

    return { seats, shown: Reactive.map(seats.value, (now) => `[${now}]`) }
  },
  Effect.map((props) => (
    <main>
      <NumberField id="seats" label="Seats" min={0} max={20} step={0.5} field={props.seats} />
      <output aria-label="Shown">{props.shown}</output>
    </main>
  )),
)
