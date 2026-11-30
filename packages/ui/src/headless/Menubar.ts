import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { along, focusAt } from "../roving.ts"
import { stateOf } from "./disclosure.ts"
import { Entry, below } from "./Menu.ts"

export { Entry, Item, popup, submenu } from "./Menu.ts"

export const BarMenu = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  items: Schema.Array(Entry),
})

export type BarMenu = typeof BarMenu.Type

const opening: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

export const make = Effect.fnUntraced(function* (options: {
  readonly label: string
  readonly menus: Array.NonEmptyReadonlyArray<BarMenu>
  readonly open: Held.Given<string> | null
}) {
  const held = yield* Held.make("open", Schema.String, "", options.open)
  const at = yield* UiState.make("at", Schema.String, options.menus[0].id)
  const handles = yield* Effect.forEach(options.menus, () => Handle.make)
  const target = yield* along
  const ids = options.menus.map(({ id }) => id)
  const idAt = (index: number): Action =>
    Option.toArray(Array.get(ids, index)).map((id) => [held.ask(id, "key"), UiState.set(at, id)])
  const moved = (event: KeyboardEvent, index: number): Action =>
    Option.toArray(target(event.key, index, ids.length)).map((next) => [
      Events.cancel(event),
      focusAt(handles, next),
    ])

  return {
    open: held.value,
    bar: Part.make({ role: "menubar", "aria-label": options.label }),
    menus: Array.zip(options.menus, handles).map(([menu, handle], index) => {
      const isOpen = Reactive.map(held.value, (now) => now === menu.id)

      return {
        ...menu,
        opener: {
          ...below,
          anchor: handle,
          onAcross: (by: number) => idAt((index + by + ids.length) % ids.length),
          onClose: (reason: Held.Reason): Action => [
            held.ask("", reason),
            Effect.map(held.get, (now) => (now === menu.id ? [] : Handle.focus(handle))),
          ],
        },
        trigger: Part.make({
          ref: handle,
          type: "button",
          role: "menuitem",
          "aria-haspopup": "menu",
          "aria-expanded": isOpen,
          "data-state": Reactive.map(isOpen, stateOf),
          tabIndex: Reactive.map(at, (now) => (now === menu.id ? 0 : -1)),
          onClick: held.askWith((now) => (now === menu.id ? "" : menu.id), "press"),
          onFocus: UiState.set(at, menu.id),
          onPointerenter: Effect.map(held.get, (now) =>
            now === "" || now === menu.id ? [] : held.ask(menu.id, "hover"),
          ),
          onKeydown: (event) =>
            opening.has(event.key)
              ? [Events.cancel(event), held.ask(menu.id, "key")]
              : moved(event, index),
        }),
      }
    }),
  }
})
