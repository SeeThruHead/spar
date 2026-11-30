import { Handle, Overlay, Props, Reactive, UiState, View } from "spar"
import type { Action } from "spar"
import { Array, Effect, Option, pipe, Schema } from "effect"
import { MenuItemView, MenuListView, MenuView } from "./MenuView.tsx"
import { focusAt, target } from "./roving.ts"

export const Item = Schema.Struct({ label: Schema.String, onChoose: Props.Action })

export type Item = typeof Item.Type

const List = pipe(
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
        items: Array.zip(items, handles).map(([item, handle], index) =>
          MenuItemView({
            label: item.label,
            handle,
            onChoose: [item.onChoose, onClose],
            onKey: (event) => {
              if (event.key === "Tab") return onClose

              return Option.match(target(event.key, index, items.length), {
                onNone: () => [],
                onSome: (next) => focusAt(handles, next),
              })
            },
          }),
        ),
      }
    },
    Effect.map(MenuListView),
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
    const list = yield* pipe(
      open,
      Reactive.when(List, {
        label: props.label,
        items: props.items,
        anchor: trigger,
        onClose: [UiState.set(open, false), Handle.focus(trigger)],
      }),
    )

    return {
      label: props.label,
      text: props.text,
      trigger,
      open,
      onToggle: UiState.update(open, (shown) => !shown),
      list,
    }
  },
  Effect.map(MenuView),
  Props.of({ label: Schema.String, text: Schema.String, items: Schema.Array(Item) }),
)
