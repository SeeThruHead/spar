import { Effect, Schema } from "effect"
import { Events, Handle, Props, UiState, View } from "spar"
import type { Element } from "spar"
import { Item, MenuList } from "./Menu.tsx"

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

export const ContextMenu = Effect.fn("ContextMenu")(
  function* (props: {
    readonly label: string
    readonly items: ReadonlyArray<Item>
    readonly content: Element
  }) {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const at = yield* UiState.make("at", Point, { x: 0, y: 0 })
    const area = yield* Handle.make
    const anchor = yield* Handle.make

    return {
      ...props,
      area,
      anchor,
      at: UiState.value(at),
      open: UiState.value(open),
      onOpen: Events.prevent((event: Asked) => [
        UiState.set(at, pointOf(event)),
        UiState.set(open, true),
      ]),
      onClose: [UiState.set(open, false), Handle.focus(area)],
    }
  },
  Effect.map(
    View.of((props) => (
      <div
        ref={props.area}
        class="spar-context"
        role="group"
        aria-label={props.label}
        tabIndex={0}
        onContextmenu={props.onOpen}
      >
        {props.content}
        <span
          ref={props.anchor}
          class="spar-context-anchor"
          style={{ left: px(props.at.x), top: px(props.at.y) }}
        />
        {props.open ? (
          <MenuList
            label={props.label}
            items={props.items}
            anchor={props.anchor}
            onAcross={null}
            onClose={props.onClose}
          />
        ) : null}
      </div>
    )),
  ),
  Props.of({ label: Schema.String, items: Schema.Array(Item), content: Props.Element }),
)
