import { Effect, Schema } from "effect"
import { Events, UiState, View } from "spar"
import { Menu } from "@spar/ui"
import type { MenuEntry } from "@spar/ui"

export const FullMenuStory = Effect.fn("FullMenuStory")(
  function* () {
    const did = yield* UiState.make("did", Schema.String, "nothing")
    const wraps = yield* UiState.make("wraps", Schema.Boolean, false)
    const size = yield* UiState.make("size", Schema.String, "small")
    const item = (label: string) => ({ label, onChoose: UiState.set(did, label) })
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
      {
        kind: "link",
        label: "Home page",
        href: "#home",
        onClick: Events.prevent(UiState.set(did, "Home page")),
      },
      { kind: "menu", label: "Share", items: [item("By mail"), item("By link")] },
    ]

    return { did, entries }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Full menu</h1>
        <Menu label="File" text="File" items={props.entries} />
        <p>
          Last choice: <output aria-label="Last choice">{props.did}</output>
        </p>
      </section>
    )),
  ),
)
