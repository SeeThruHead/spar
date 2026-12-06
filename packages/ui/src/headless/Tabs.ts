import { Array, Effect, Option, Schema } from "effect"
import { Handle, Held, Part, Reactive } from "spar"
import type { Action } from "spar"
import { along, focusAt } from "../roving.ts"

type Named = { readonly id: string; readonly disabled?: boolean }

export type Activation = "automatic" | "manual"

export type Orientation = "horizontal" | "vertical"

const across: Readonly<Record<Orientation, ReadonlyArray<string>>> = {
  horizontal: ["ArrowUp", "ArrowDown"],
  vertical: ["ArrowLeft", "ArrowRight"],
}

const isAcross = (orientation: Orientation | undefined, key: string): boolean =>
  orientation !== undefined && across[orientation].includes(key)

export const make = Effect.fnUntraced(function* <Tab extends Named>(options: {
  readonly label: string | Reactive.Reactive<string>
  readonly tabs: Array.NonEmptyReadonlyArray<Tab>
  readonly selected: Held.Given<string> | null
  readonly activation?: Activation
  readonly orientation?: Orientation
}) {
  const held = yield* Held.make("selected", Schema.String, options.tabs[0].id, options.selected)
  const handles = yield* Effect.forEach(options.tabs, () => Handle.make)
  const target = yield* along
  const isOff = (tab: Tab): boolean => tab.disabled === true
  const onlyMoves = (tab: Tab): boolean => options.activation === "manual" || isOff(tab)
  const selectedAt = (tab: Tab, index: number): Action => [
    held.ask(tab.id, "key"),
    Effect.map(held.get, (now) => (now === tab.id ? focusAt(handles, index) : [])),
  ]
  const go = (index: number): Action =>
    Option.toArray(Array.get(options.tabs, index)).map((tab) =>
      onlyMoves(tab) ? focusAt(handles, index) : selectedAt(tab, index),
    )
  const keyed = (key: string, index: number): Option.Option<number> =>
    isAcross(options.orientation, key) ? Option.none() : target(key, index, options.tabs.length)

  return {
    selected: held.value,
    list: Part.make({
      role: "tablist",
      "aria-label": options.label,
      "aria-orientation": options.orientation ?? null,
    }),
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
          "aria-disabled": isOff(tab) ? true : null,
          tabIndex: Reactive.map(isSelected, (is) => (is ? 0 : -1)),
          onClick: isOff(tab) ? [] : held.ask(tab.id, "press"),
          onKeydown: (event) =>
            Option.match(keyed(event.key, index), { onNone: () => [], onSome: go }),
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
