import { Effect, Schema } from "effect"
import { UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

export const Named = Effect.fn("Named")(
  function* () {
    const name = yield* UiState.make("name", Schema.String, "Inbox")
    const tabs = yield* Headless.Tabs.make({
      label: UiState.value(name),
      tabs: [{ id: "all" }, { id: "unread" }],
      selected: null,
    })
    const panel = Headless.Dialog.panel({
      id: "agent",
      label: UiState.value(name),
      onClose: () => [],
    })

    return {
      list: tabs.list,
      dialog: panel.part,
      onRename: UiState.set(name, "Archive"),
    }
  },
  Effect.map(
    View.of(({ list, dialog, onRename }) => (
      <main>
        <div use={list} />
        <section use={dialog} />
        <button onClick={onRename}>Rename</button>
      </main>
    )),
  ),
)
