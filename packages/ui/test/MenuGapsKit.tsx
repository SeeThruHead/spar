import { Effect, Schema } from "effect"
import { Events, UiState, View } from "spar"
import { DirectionProvider, Menu, Menubar } from "../src/index.ts"
import type { MenuEntry } from "../src/index.ts"

const entriesOf = Effect.fnUntraced(function* () {
  const did = yield* UiState.make("did", Schema.String, "")
  const wraps = yield* UiState.make("wraps", Schema.Boolean, false)
  const size = yield* UiState.make("size", Schema.String, "small")
  const note = (what: string) => UiState.update(did, (now) => `${now}${what}, `)
  const item = (label: string) => ({ label, onChoose: note(label) })
  const entries: ReadonlyArray<MenuEntry> = [
    item("Open"),
    { ...item("Print"), disabled: true },
    { kind: "separator" },
    {
      kind: "check",
      label: "Wrap lines",
      checked: wraps,
      onChoose: UiState.update(wraps, (now) => !now),
    },
    { kind: "check", label: "Locked", checked: wraps, onChoose: note("Locked"), disabled: true },
    {
      kind: "radios",
      label: "Size",
      choices: [
        { value: "small", label: "Small" },
        { value: "large", label: "Large" },
      ],
      value: size,
      onChange: (next) => UiState.set(size, next),
    },
    { kind: "group", label: "Help", items: [item("Guide")] },
    { kind: "link", label: "Home page", href: "#home", onClick: Events.prevent(note("Home")) },
    {
      kind: "menu",
      label: "Share",
      items: [
        item("By mail"),
        item("By link"),
        { kind: "menu", label: "More ways", items: [item("By pigeon")] },
      ],
    },
    { kind: "menu", label: "Export", items: [item("As text")] },
    { kind: "menu", label: "Nothing here", items: [] },
  ]

  return { did, entries }
})

export const FullMenu = Effect.fn("FullMenu")(
  function* () {
    return yield* entriesOf()
  },
  Effect.map(
    View.of((props) => (
      <main>
        <Menu label="File" text="File" items={props.entries} />
        <output aria-label="did">{props.did}</output>
      </main>
    )),
  ),
)

export const Bar = Effect.fn("Bar")(
  function* () {
    const { did, entries } = yield* entriesOf()

    return {
      did,
      menus: [
        { id: "file", title: "File", items: entries },
        { id: "edit", title: "Edit", items: [{ label: "Undo", onChoose: Effect.void }] },
      ] as const,
    }
  },
  Effect.map((props) => (
    <main>
      <Menubar label="Main" menus={props.menus} />
      <output aria-label="did">{props.did}</output>
    </main>
  )),
)

export const RightToLeft = DirectionProvider("rtl", View.mount(FullMenu, {}))
