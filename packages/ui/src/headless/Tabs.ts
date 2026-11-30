import { Array, Effect, Option, Schema } from "effect"
import { Handle, Held, Part, Reactive } from "spar"
import type { Action } from "spar"
import { along, focusAt } from "../roving.ts"

type Named = { readonly id: string }

export const make = Effect.fnUntraced(function* <Tab extends Named>(options: {
  readonly label: string
  readonly tabs: Array.NonEmptyReadonlyArray<Tab>
  readonly selected: Held.Given<string> | null
}) {
  const held = yield* Held.make("selected", Schema.String, options.tabs[0].id, options.selected)
  const handles = yield* Effect.forEach(options.tabs, () => Handle.make)
  const ids = options.tabs.map(({ id }) => id)
  const target = yield* along
  const go = (index: number): Action =>
    Option.toArray(Array.get(ids, index)).map((id) => [
      held.ask(id, "key"),
      Effect.map(held.get, (now) => (now === id ? focusAt(handles, index) : [])),
    ])

  return {
    selected: held.value,
    list: Part.make({ role: "tablist", "aria-label": options.label }),
    tabs: Array.zip(options.tabs, handles).map(([tab, handle], index) => {
      const isSelected = Reactive.map(held.value, (now) => now === tab.id)

      return {
        ...tab,
        tab: Part.make({
          ref: handle,
          type: "button",
          role: "tab",
          id: `${tab.id}-tab`,
          "aria-controls": `${tab.id}-panel`,
          "aria-selected": isSelected,
          tabIndex: Reactive.map(isSelected, (is) => (is ? 0 : -1)),
          onClick: held.ask(tab.id, "press"),
          onKeydown: (event) =>
            Option.match(target(event.key, index, ids.length), { onNone: () => [], onSome: go }),
        }),
        panel: Part.make({
          role: "tabpanel",
          id: `${tab.id}-panel`,
          "aria-labelledby": `${tab.id}-tab`,
          hidden: Reactive.map(isSelected, (is) => !is),
          tabIndex: 0,
        }),
      }
    }),
  }
})
