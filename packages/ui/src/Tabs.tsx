import { Handle, Props, UiState, View } from "spar"
import type { Action } from "spar"
import { Array, Effect, Option, Schema } from "effect"
import { along, focusAt } from "./roving.ts"

export const Tab = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  content: Props.Element,
})

export type Tab = typeof Tab.Type

export const Tabs = Effect.fn("Tabs")(
  function* (props: { readonly label: string; readonly tabs: Array.NonEmptyReadonlyArray<Tab> }) {
    const selected = yield* UiState.make("selected", Schema.String, props.tabs[0].id)
    const handles = yield* Effect.forEach(props.tabs, () => Handle.make)
    const ids = props.tabs.map((tab) => tab.id)
    const target = yield* along
    const go = (index: number): Action => [
      Option.toArray(Array.get(ids, index)).map((id) => UiState.set(selected, id)),
      focusAt(handles, index),
    ]

    return {
      label: props.label,
      selected: UiState.value(selected),
      tabs: Array.zip(props.tabs, handles).map(([tab, handle], index) => ({
        ...tab,
        handle,
        onSelect: UiState.set(selected, tab.id),
        onKey: (event: KeyboardEvent) =>
          Option.match(target(event.key, index, ids.length), { onNone: () => [], onSome: go }),
      })),
    }
  },
  Effect.map(
    View.of(({ label, selected, tabs }) => (
      <div class="spar-tabs">
        <div role="tablist" aria-label={label}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              ref={tab.handle}
              type="button"
              role="tab"
              id={`${tab.id}-tab`}
              aria-controls={`${tab.id}-panel`}
              aria-selected={selected === tab.id}
              tabIndex={selected === tab.id ? 0 : -1}
              onClick={tab.onSelect}
              onKeydown={tab.onKey}
            >
              {tab.title}
            </button>
          ))}
        </div>
        {tabs.map((tab) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`${tab.id}-panel`}
            aria-labelledby={`${tab.id}-tab`}
            hidden={selected !== tab.id}
            tabIndex={0}
          >
            {tab.content}
          </div>
        ))}
      </div>
    )),
  ),
  Props.of({ label: Schema.String, tabs: Schema.NonEmptyArray(Tab) }),
)
