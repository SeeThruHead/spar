import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Props, UiState, View } from "spar"
import type { Action } from "spar"
import { Item, MenuList } from "./Menu.tsx"
import { along, focusAt } from "./roving.ts"

export const BarMenu = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  items: Schema.Array(Item),
})

export type BarMenu = typeof BarMenu.Type

const opening: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp"])

export const Menubar = Effect.fn("Menubar")(
  function* (props: {
    readonly label: string
    readonly menus: Array.NonEmptyReadonlyArray<BarMenu>
  }) {
    const open = yield* UiState.make("open", Schema.String, "")
    const at = yield* UiState.make("at", Schema.String, props.menus[0].id)
    const handles = yield* Effect.forEach(props.menus, () => Handle.make)
    const target = yield* along
    const ids = props.menus.map(({ id }) => id)
    const idAt = (index: number): Action =>
      Option.toArray(Array.get(ids, index)).map((id) => [
        UiState.set(open, id),
        UiState.set(at, id),
      ])
    const moved = (event: KeyboardEvent, index: number): Action =>
      Option.toArray(target(event.key, index, ids.length)).map((next) => [
        Events.cancel(event),
        focusAt(handles, next),
      ])

    return {
      label: props.label,
      open: UiState.value(open),
      at: UiState.value(at),
      menus: Array.zip(props.menus, handles).map(([menu, handle], index) => ({
        ...menu,
        handle,
        onFocus: UiState.set(at, menu.id),
        onToggle: UiState.update(open, (now) => (now === menu.id ? "" : menu.id)),
        onPass: Effect.map(open.get, (now) =>
          now === "" || now === menu.id ? [] : UiState.set(open, menu.id),
        ),
        onKey: (event: KeyboardEvent) =>
          opening.has(event.key)
            ? [Events.cancel(event), UiState.set(open, menu.id)]
            : moved(event, index),
        onAcross: (by: number) => idAt((index + by + ids.length) % ids.length),
        onClose: [UiState.set(open, ""), Handle.focus(handle)],
      })),
    }
  },
  Effect.map(
    View.of(({ label, open, at, menus }) => (
      <ul class="spar-menubar" role="menubar" aria-label={label}>
        {menus.map((menu) => (
          <li key={menu.id} role="none">
            <button
              ref={menu.handle}
              type="button"
              role="menuitem"
              class="spar-button spar-quiet"
              aria-haspopup="menu"
              aria-expanded={open === menu.id}
              tabIndex={at === menu.id ? 0 : -1}
              onClick={menu.onToggle}
              onFocus={menu.onFocus}
              onPointerenter={menu.onPass}
              onKeydown={menu.onKey}
            >
              {menu.title}
            </button>
            {open === menu.id ? (
              <MenuList
                label={menu.title}
                items={menu.items}
                anchor={menu.handle}
                onAcross={menu.onAcross}
                onClose={menu.onClose}
              />
            ) : null}
          </li>
        ))}
      </ul>
    )),
  ),
  Props.of({ label: Schema.String, menus: Schema.NonEmptyArray(BarMenu) }),
)
