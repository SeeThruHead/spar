import { Array, Effect, Option, Schema } from "effect"
import { Handle, Held, Overlay, Part, Props } from "spar"
import type { Action } from "spar"
import { Direction, facing, focusAt, target } from "../roving.ts"
import { opened } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"

export const Item = Schema.Struct({ label: Schema.String, onChoose: Props.Action })

export type Item = typeof Item.Type

export const Opener = Schema.Struct({
  anchor: Props.Handle,
  onClose: Props.Callback(Held.Reason),
  onAcross: Schema.NullOr(Props.Callback(Schema.Int)),
})

export type Opener = typeof Opener.Type

export const Menu = Schema.Struct({
  ...Opener.fields,
  open: Props.Reactive(Schema.Boolean),
  trigger: Part.Part,
})

export type Menu = typeof Menu.Type

export const make = Effect.fnUntraced(function* (options: OpenOptions) {
  const { held, anchor, state, onClose, onToggle } = yield* opened(options)

  return {
    open: held.value,
    anchor,
    onAcross: null,
    trigger: Part.make({
      ref: anchor,
      type: "button",
      "aria-haspopup": "menu",
      "aria-expanded": held.value,
      "data-state": state,
      onClick: onToggle,
    }),
    onClose,
  }
})

const across: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 }

const sideways = (onAcross: Opener["onAcross"], key: string): Option.Option<Action> =>
  Option.flatMap(Option.fromNullOr(onAcross), (move) =>
    Option.map(Option.fromUndefinedOr(across[key]), move),
  )

const stepped = (handles: ReadonlyArray<Handle.Handle>, index: number, key: string): Action =>
  Option.match(target(key, index, handles.length), {
    onNone: () => [],
    onSome: (next) => focusAt(handles, next),
  })

export const popup = Effect.fnUntraced(function* (
  opener: Opener,
  options: { readonly label: string; readonly items: ReadonlyArray<Item> },
) {
  const direction = yield* Direction
  const handles = yield* Effect.forEach(options.items, () => Handle.make)
  const place = yield* Overlay.position(opener.anchor)

  yield* Overlay.dismissable({ onDismiss: opener.onClose, anchor: opener.anchor })
  yield* Effect.forEach(Array.take(handles, 1), Overlay.initialFocus)

  const onKey =
    (index: number) =>
    (event: KeyboardEvent): Action => {
      if (event.key === "Tab") return opener.onClose("key")

      const key = facing(direction, event.key)

      return Option.getOrElse(sideways(opener.onAcross, key), () => stepped(handles, index, key))
    }

  return {
    part: Part.make({
      role: "menu",
      "aria-label": options.label,
      "data-state": "open",
      style: place,
    }),
    items: Array.zip(options.items, handles).map(([item, handle], index) => ({
      index,
      label: item.label,
      part: Part.make({
        ref: handle,
        type: "button",
        role: "menuitem",
        tabIndex: -1,
        onClick: [item.onChoose, opener.onClose("choose")],
        onKeydown: onKey(index),
      }),
    })),
  }
})
