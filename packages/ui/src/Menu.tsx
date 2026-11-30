import { Handle, Overlay, Props, UiState, View } from "spar"
import type { Action } from "spar"
import { Array, Effect, Option, pipe, Schema } from "effect"
import { focusAt, target } from "./roving.ts"

export const Item = Schema.Struct({ label: Schema.String, onChoose: Props.Action })

export type Item = typeof Item.Type

export const MenuList = pipe(
  Effect.fn("MenuList")(
    function* ({
      label,
      items,
      anchor,
      onClose,
    }: {
      readonly label: string
      readonly items: ReadonlyArray<Item>
      readonly anchor: Handle.Handle
      readonly onClose: Action
    }) {
      const handles = yield* Effect.forEach(items, () => Handle.make)
      const place = yield* Overlay.position(anchor)

      yield* Overlay.dismissable({ onDismiss: onClose, anchor })
      yield* Effect.forEach(Array.take(handles, 1), Overlay.initialFocus)

      return {
        label,
        place,
        items: Array.zip(items, handles).map(([item, handle], index) => ({
          index,
          label: item.label,
          handle,
          onChoose: [item.onChoose, onClose],
          onKey: (event: KeyboardEvent) => {
            if (event.key === "Tab") return onClose

            return Option.match(target(event.key, index, items.length), {
              onNone: () => [],
              onSome: (next) => focusAt(handles, next),
            })
          },
        })),
      }
    },
    Effect.map(
      View.of(({ label, place, items }) => (
        <ul role="menu" class="spar-menu" aria-label={label} style={place}>
          {items.map((item) => (
            <li key={item.index} role="none">
              <button
                ref={item.handle}
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={item.onChoose}
                onKeydown={item.onKey}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )),
    ),
    Props.of({
      label: Schema.String,
      items: Schema.Array(Item),
      anchor: Props.Handle,
      onClose: Props.Action,
    }),
  ),
  View.portal,
)

export const Menu = Effect.fn("Menu")(
  function* (props: {
    readonly label: string
    readonly text: string
    readonly items: ReadonlyArray<Item>
  }) {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const trigger = yield* Handle.make

    return {
      ...props,
      trigger,
      open: UiState.value(open),
      onToggle: UiState.update(open, (shown) => !shown),
      onClose: [UiState.set(open, false), Handle.focus(trigger)],
    }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-menu-anchor">
        <button
          ref={props.trigger}
          type="button"
          class="spar-button spar-quiet"
          aria-label={props.label}
          aria-haspopup="menu"
          aria-expanded={props.open}
          onClick={props.onToggle}
        >
          {props.text}
        </button>
        {props.open ? (
          <MenuList
            label={props.label}
            items={props.items}
            anchor={props.trigger}
            onClose={props.onClose}
          />
        ) : null}
      </span>
    )),
  ),
  Props.of({ label: Schema.String, text: Schema.String, items: Schema.Array(Item) }),
)
