import { Effect, Schema } from "effect"
import type { Array } from "effect"
import { Held, Props, View } from "spar"
import * as Headless from "./headless/Tabs.ts"

export const Tab = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  content: Props.Element,
})

export type Tab = typeof Tab.Type

export const Tabs = Effect.fn("Tabs")(
  function* (props: {
    readonly label: string
    readonly tabs: Array.NonEmptyReadonlyArray<Tab>
    readonly selected?: Held.Given<string>
  }) {
    return yield* Headless.make({
      label: props.label,
      tabs: props.tabs,
      selected: props.selected ?? null,
    })
  },
  Effect.map(
    View.of(({ list, tabs }) => (
      <div class="spar-tabs">
        <div use={list}>
          {tabs.map((tab) => (
            <button key={tab.id} use={tab.tab}>
              {tab.title}
            </button>
          ))}
        </div>
        {tabs.map((tab) => (
          <div key={tab.id} use={tab.panel}>
            {tab.content}
          </div>
        ))}
      </div>
    )),
  ),
  Props.of({
    label: Schema.String,
    tabs: Schema.NonEmptyArray(Tab),
    selected: Schema.optionalKey(Held.Given(Schema.String)),
  }),
)
