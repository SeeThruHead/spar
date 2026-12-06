import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { Direction, facing, focusAt } from "../roving.ts"
import { flatten, rangeOf, tabStop, toggled, visibleOf } from "../treeing.ts"
import type { Flat, Node } from "../treeing.ts"

export type { Node } from "../treeing.ts"

const Values = Schema.Array(Schema.String)

const steps: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 }

export const make = Effect.fnUntraced(function* (options: {
  readonly label: string
  readonly data: ReadonlyArray<Node>
  readonly expanded: Held.Given<ReadonlyArray<string>> | null
  readonly selected: Held.Given<ReadonlyArray<string>> | null
  readonly multiple?: boolean
  readonly expandOnClick?: boolean
  readonly expandOnSpace?: boolean
  readonly selectOnClick?: boolean
  readonly allowRangeSelection?: boolean
}) {
  const flat = flatten(options.data)
  const multiple = options.multiple ?? false
  const ranges = multiple && (options.allowRangeSelection ?? true)
  const expanded = yield* Held.make("expanded", Values, [], options.expanded)
  const selected = yield* Held.make("selected", Values, [], options.selected)
  const active = yield* UiState.make("active", Schema.String, "")
  const anchor = yield* UiState.make("anchor", Schema.String, "")
  const handles = yield* Effect.forEach(flat, () => Handle.make)
  const direction = yield* Direction
  const visible = Reactive.map(expanded.value, (open) => visibleOf(flat, open))
  const stops = yield* Reactive.zip(visible, active)
  const stop = Reactive.map(stops, ([shown, now]) => tabStop(flat, shown, now))
  const ranging = yield* Reactive.zip(visible, anchor)
  const placed = yield* Reactive.zip(visible, expanded.value)
  const focusOn = (value: string): Action => [
    UiState.set(active, value),
    focusAt(
      handles,
      flat.findIndex((node) => node.value === value),
    ),
  ]
  const toggle = (value: string, reason: Held.Reason): Action =>
    Effect.map(expanded.get, (open) => expanded.ask(toggled(open, value), reason))
  const ranged = (from: string, to: string, reason: Held.Reason): Action =>
    Effect.map(ranging.get, ([shown, kept]) =>
      selected.ask(rangeOf(shown, kept === "" ? from : kept, to), reason),
    )
  const picked = (value: string): Action => [
    UiState.set(anchor, value),
    multiple
      ? Effect.map(selected.get, (now) => selected.ask(toggled(now, value), "choose"))
      : selected.ask([value], "choose"),
  ]
  const rightOf = (node: Flat, open: ReadonlyArray<string>): Action => {
    if (node.firstChild === null) return []
    if (!open.includes(node.value)) return expanded.ask([...open, node.value], "key")

    return focusOn(node.firstChild)
  }
  const leftOf = (node: Flat, open: ReadonlyArray<string>): Action => {
    if (open.includes(node.value)) {
      return expanded.ask(
        open.filter((value) => value !== node.value),
        "key",
      )
    }

    return node.parent === null ? [] : focusOn(node.parent)
  }
  const stepped = (node: Flat, to: Option.Option<string>, shift: boolean): Option.Option<Action> =>
    Option.map(to, (value) => [
      focusOn(value),
      shift && ranges ? ranged(node.value, value, "key") : [],
    ])
  const keyAction = (
    node: Flat,
    event: KeyboardEvent,
    [shown, open]: readonly [ReadonlyArray<string>, ReadonlyArray<string>],
  ): Option.Option<Action> => {
    const key = facing(direction, event.key)
    const step = steps[key]
    if (step !== undefined)
      return stepped(node, Array.get(shown, shown.indexOf(node.value) + step), event.shiftKey)
    if (key === "Home") return Option.map(Array.head(shown), focusOn)
    if (key === "End") return Option.map(Array.last(shown), focusOn)
    if (key === "ArrowRight") return Option.some(rightOf(node, open))
    if (key === "ArrowLeft") return Option.some(leftOf(node, open))
    if (key !== " ") return Option.none()

    return options.expandOnSpace !== false && node.hasChildren
      ? Option.some(toggle(node.value, "key"))
      : Option.none()
  }
  const keyed =
    (node: Flat) =>
    (event: KeyboardEvent): Action =>
      Effect.map(placed.get, (now) =>
        Option.match(keyAction(node, event, now), {
          onNone: () => [],
          onSome: (action) => [Events.cancel(event), action],
        }),
      )
  const choice = (node: Flat, event: MouseEvent): Action => {
    if (event.shiftKey && ranges)
      return Effect.map(active.get, (from) => ranged(from, node.value, "choose"))

    return options.selectOnClick === true ? picked(node.value) : []
  }
  const pressed =
    (node: Flat) =>
    (event: MouseEvent): Action => [
      choice(node, event),
      UiState.set(active, node.value),
      options.expandOnClick !== false && node.hasChildren ? toggle(node.value, "press") : [],
    ]

  return {
    expanded: expanded.value,
    selected: selected.value,
    root: Part.make({
      role: "tree",
      "aria-label": options.label,
      "aria-multiselectable": multiple,
    }),
    rows: Array.zip(flat, handles).map(([node, handle]) => {
      const isOpen = Reactive.map(expanded.value, (open) => open.includes(node.value))
      const isSelected = Reactive.map(selected.value, (now) => now.includes(node.value))

      return {
        key: node.value,
        value: node.value,
        text: node.label,
        level: node.level,
        parent: node.parent,
        hasChildren: node.hasChildren,
        shown: Reactive.map(visible, (now) => now.includes(node.value)),
        expanded: isOpen,
        selected: isSelected,
        item: Part.make({
          ref: handle,
          role: "treeitem",
          tabIndex: Reactive.map(stop, (value) => (value === node.value ? 0 : -1)),
          "aria-level": node.level,
          "aria-setsize": node.setSize,
          "aria-posinset": node.posInSet,
          "aria-expanded": node.hasChildren ? isOpen : null,
          "aria-selected": isSelected,
          onKeydown: keyed(node),
          onFocus: UiState.set(active, node.value),
        }),
        label: Part.make({ onClick: pressed(node) }),
        group: Part.make({ role: "group", hidden: Reactive.map(isOpen, (open) => !open) }),
      }
    }),
  }
})
