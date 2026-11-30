import { Effect, Schema } from "effect"
import { Events, Handle, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { opened } from "./disclosure.ts"
import type { OpenOptions } from "./disclosure.ts"
import { below } from "./Menu.ts"

export { Entry, Item, popup, submenu } from "./Menu.ts"

const Point = Schema.Struct({ x: Schema.Finite, y: Schema.Finite })

type Point = typeof Point.Type

type Asked = MouseEvent & { readonly currentTarget: HTMLElement }

const isFromKeyboard = ({ clientX, clientY }: Asked): boolean => clientX === 0 && clientY === 0

const pointOf = (event: Asked): Point => {
  if (!isFromKeyboard(event)) return { x: event.clientX, y: event.clientY }

  const { x, y } = event.currentTarget.getBoundingClientRect()

  return { x, y }
}

const px = (length: number): string => `${length}px`

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & { readonly label: string },
) {
  const { held, anchor: area, onClose } = yield* opened(options)
  const at = yield* UiState.make("at", Point, { x: 0, y: 0 })
  const anchor = yield* Handle.make
  const onOpen = (event: Asked): Action => [
    UiState.set(at, pointOf(event)),
    held.ask(true, "press"),
  ]

  return {
    ...below,
    open: held.value,
    anchor,
    onAcross: null,
    onClose,
    area: Part.make({
      ref: area,
      role: "group",
      "aria-label": options.label,
      tabIndex: 0,
      onContextmenu: Events.prevent(onOpen),
    }),
    point: Part.make({
      ref: anchor,
      style: {
        left: Reactive.map(at, ({ x }) => px(x)),
        top: Reactive.map(at, ({ y }) => px(y)),
      },
    }),
  }
})
