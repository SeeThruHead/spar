import { Effect } from "effect"
import { View } from "spar"
import * as Headless from "../src/headless/index.ts"
import type { Activation, Orientation } from "../src/headless/Tabs.ts"

type Part = { readonly id: string; readonly title: string; readonly disabled?: boolean }

const parts: readonly [Part, ...Array<Part>] = [
  { id: "one", title: "One" },
  { id: "two", title: "Two" },
  { id: "three", title: "Three", disabled: true },
]

export const OwnTabs = (activation: Activation, orientation: Orientation) =>
  Effect.fn("OwnTabs")(
    function* () {
      return yield* Headless.Tabs.make({
        label: "Parts",
        tabs: parts,
        selected: null,
        activation,
        orientation,
      })
    },
    Effect.map(
      View.of(({ list, tabs }) => (
        <main>
          <div use={list}>
            {tabs.map((tab) => (
              <button key={tab.id} use={tab.tab}>
                {tab.title}
              </button>
            ))}
          </div>
          {tabs.map((tab) => (
            <div key={tab.id} use={tab.panel}>
              {tab.title} panel
            </div>
          ))}
        </main>
      )),
    ),
  )
