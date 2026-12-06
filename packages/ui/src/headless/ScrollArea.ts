import { Effect, Schema } from "effect"
import { Handle, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { captured } from "./pointer.ts"
import type { Pressed } from "./pointer.ts"
import {
  axesOf,
  cornerOf,
  draggedTo,
  isVisible,
  maxScroll,
  offsetOf,
  overflows,
  reached,
  thumbOf,
} from "./scrolling.ts"
import type { Axis, Bars, Edge, Look, Now, Position, Type } from "./scrolling.ts"

export type { Axis, Bars, Edge, Position, Type } from "./scrolling.ts"

export const part = (label: string): Part.Part =>
  Part.make({ role: "region", "aria-label": label, tabIndex: 0 })

const Placed = Schema.Struct({ x: Schema.Finite, y: Schema.Finite })

const Seen = Schema.Struct({
  shown: Schema.Boolean,
  token: Schema.Int,
  drag: Schema.NullOr(
    Schema.Struct({
      axis: Schema.Literals(["x", "y"]),
      pointer: Schema.Finite,
      scroll: Schema.Finite,
    }),
  ),
})

const orientation: Readonly<Record<Axis, string>> = { x: "horizontal", y: "vertical" }

const px = (length: number): string => `${length}px`

const pointerOf = (axis: Axis, event: PointerEvent): number =>
  axis === "x" ? event.clientX : event.clientY

const isSame = (one: Position, other: Position): boolean => one.x === other.x && one.y === other.y

const isAtEnd = (size: Handle.Size, top: number): boolean => top >= maxScroll(size, "y") - 1

export const make = Effect.fnUntraced(function* (options: {
  readonly label: string
  readonly type?: Type
  readonly scrollbars?: Bars
  readonly scrollbarSize?: number
  readonly scrollHideDelay?: number
  readonly onScrollPositionChange?: (position: Position) => Action
  readonly onReached?: (edge: Edge) => Action
  readonly stickToEnd?: boolean
}) {
  const look: Look = {
    type: options.type ?? "hover",
    bars: options.scrollbars ?? "xy",
    barSize: options.scrollbarSize ?? 12,
  }
  const delay = options.scrollHideDelay ?? 1000
  const axes = axesOf(look.bars)
  const viewport = yield* Handle.make
  const size = yield* Handle.size(viewport)
  const position = yield* UiState.make("position", Placed, { x: 0, y: 0 })
  const asked = yield* UiState.make("asked", Placed, { x: 0, y: 0 })
  const seen = yield* UiState.make("seen", Seen, { shown: false, token: 0, drag: null })
  const sticks = options.stickToEnd === true
  const pinned = yield* UiState.make("pinned", Schema.Boolean, sticks)
  const following = yield* Reactive.zip(pinned, size)
  const wanted = yield* Reactive.zip(asked, following)
  const top = Reactive.map(wanted, ([at, [is, measured]]) => (is ? maxScroll(measured, "y") : at.y))
  const pinnedBy = (before: Now, at: Position): Action => {
    if (!sticks) return []
    if (isAtEnd(before.size, at.y)) return UiState.set(pinned, true)

    return at.y < before.position.y ? UiState.set(pinned, false) : []
  }
  const draggedPin = (measured: Handle.Size, axis: Axis, to: number): Action =>
    sticks && axis === "y" ? UiState.set(pinned, isAtEnd(measured, to)) : []
  const placed = yield* Reactive.zip(position, seen)
  const both = yield* Reactive.zip(size, placed)
  const now = Reactive.map(both, ([measured, [at, bars]]): Now => ({
    size: measured,
    position: at,
    seen: bars,
  }))
  const hideLater = (show: boolean): Action =>
    Effect.map(seen.get, (was) => {
      const token = was.token + 1
      const hide = Effect.andThen(
        Effect.sleep(delay),
        Effect.map(seen.get, (later) =>
          later.token === token && later.drag === null
            ? UiState.set(seen, { ...later, shown: false })
            : [],
        ),
      )

      return [UiState.set(seen, { ...was, token, shown: show || was.shown }), hide]
    })
  const told = (before: Now, at: Position): Action => [
    options.onScrollPositionChange?.(at) ?? [],
    reached(before.size, before.position, at).map((edge) => options.onReached?.(edge) ?? []),
  ]
  const scrolled = (event: Event & { readonly currentTarget: HTMLElement }): Action => {
    const at = { x: event.currentTarget.scrollLeft, y: event.currentTarget.scrollTop }

    return Effect.map(now.get, (before) =>
      isSame(before.position, at)
        ? []
        : [
            UiState.set(position, at),
            UiState.set(asked, at),
            pinnedBy(before, at),
            look.type === "scroll" ? hideLater(true) : [],
            told(before, at),
          ],
    )
  }
  const pressed =
    (axis: Axis) =>
    (event: Pressed): Action => {
      const pointer = pointerOf(axis, event)

      return Effect.map(now.get, ({ position: at, seen: was }) => [
        captured(event),
        UiState.set(seen, { ...was, drag: { axis, pointer, scroll: at[axis] } }),
      ])
    }
  const moved = (event: PointerEvent): Action =>
    Effect.map(now.get, (state) => {
      const { drag } = state.seen
      if (drag === null) return []

      const to = draggedTo(state, look, drag, pointerOf(drag.axis, event))

      return [
        UiState.set(asked, { ...state.position, [drag.axis]: to }),
        draggedPin(state.size, drag.axis, to),
      ]
    })
  const released = (): Action =>
    Effect.map(seen.get, (was) =>
      was.drag === null
        ? []
        : [
            UiState.set(seen, { ...was, drag: null }),
            look.type === "scroll" ? hideLater(false) : [],
          ],
    )
  const hovers = look.type === "hover"
  const thumbStyle = (axis: Axis) => {
    const length = Reactive.map(now, (state) => px(thumbOf(state, look, axis)))
    const transform = Reactive.map(now, (state) => {
      const offset = px(offsetOf(state, look, axis))

      return axis === "x" ? `translate3d(${offset}, 0, 0)` : `translate3d(0, ${offset}, 0)`
    })

    return axis === "x" ? { width: length, transform } : { height: length, transform }
  }
  const cornerSize = Reactive.map(now, (state) => cornerOf(state, look))
  const corner = Reactive.map(cornerSize, px)

  return {
    axes,
    position: UiState.value(position),
    visible: (axis: Axis) => Reactive.map(now, (state) => isVisible(state, look, axis)),
    overflowing: (axis: Axis) => Reactive.map(size, (measured) => overflows(measured, axis)),
    cornerSize,
    pinned: UiState.value(pinned),
    pin: UiState.set(pinned, true),
    root: Part.make({
      onPointerenter: hovers
        ? UiState.update(seen, (was) => ({ ...was, shown: true, token: was.token + 1 }))
        : [],
      onPointerleave: hovers ? hideLater(false) : [],
    }),
    viewport: Part.make({
      ref: viewport,
      role: "region",
      "aria-label": options.label,
      tabIndex: 0,
      scrollLeft: Reactive.map(asked, ({ x }) => x),
      scrollTop: top,
      style: {
        overflowX: axes.includes("x") ? "scroll" : "hidden",
        overflowY: axes.includes("y") ? "scroll" : "hidden",
      },
      onScroll: scrolled,
    }),
    content: Part.make({}),
    scrollbar: (axis: Axis) =>
      Part.make({
        "data-orientation": orientation[axis],
        "data-state": Reactive.map(now, (state) =>
          isVisible(state, look, axis) ? "visible" : "hidden",
        ),
        "data-hidden": look.type === "never" ? "" : null,
      }),
    thumb: (axis: Axis) =>
      Part.make({
        "data-state": Reactive.map(size, (measured) =>
          overflows(measured, axis) ? "visible" : "hidden",
        ),
        "data-dragging": Reactive.map(seen, ({ drag }) => (drag?.axis === axis ? "" : null)),
        style: thumbStyle(axis),
        onPointerdown: pressed(axis),
        onPointermove: moved,
        onPointerup: released,
        onPointercancel: released,
      }),
    corner: Part.make({
      "data-hidden": Reactive.map(now, (state) => (cornerOf(state, look) === 0 ? "" : null)),
      style: { width: corner, height: corner },
    }),
  }
})
