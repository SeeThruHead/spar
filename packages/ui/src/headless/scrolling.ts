import type { Handle } from "spar"

export type Axis = "x" | "y"

export type Type = "auto" | "always" | "scroll" | "hover" | "never"

export type Bars = "xy" | "x" | "y" | "none"

export type Edge = "top" | "bottom" | "left" | "right"

export type Position = { readonly x: number; readonly y: number }

export type Drag = { readonly axis: Axis; readonly pointer: number; readonly scroll: number }

export type Seen = { readonly shown: boolean; readonly token: number; readonly drag: Drag | null }

export type Look = { readonly type: Type; readonly bars: Bars; readonly barSize: number }

export type Now = { readonly size: Handle.Size; readonly position: Position; readonly seen: Seen }

export const minThumb = 18

export const axesOf = (bars: Bars): ReadonlyArray<Axis> => {
  if (bars === "none") return []

  return bars === "xy" ? ["x", "y"] : [bars]
}

const viewportOf = (size: Handle.Size, axis: Axis): number =>
  axis === "x" ? size.width : size.height

const contentOf = (size: Handle.Size, axis: Axis): number =>
  axis === "x" ? size.scrollWidth : size.scrollHeight

export const maxScroll = (size: Handle.Size, axis: Axis): number =>
  Math.max(0, contentOf(size, axis) - viewportOf(size, axis))

export const overflows = (size: Handle.Size, axis: Axis): boolean => maxScroll(size, axis) > 0

const shownFor = (now: Now, type: Type, axis: Axis): boolean => {
  if (type === "never") return false
  if (type === "always") return true
  if (type === "auto") return overflows(now.size, axis)

  return (now.seen.shown || now.seen.drag !== null) && overflows(now.size, axis)
}

export const isVisible = (now: Now, look: Look, axis: Axis): boolean =>
  axesOf(look.bars).includes(axis) && shownFor(now, look.type, axis)

export const cornerOf = (now: Now, look: Look): number => {
  const axes = axesOf(look.bars)
  if (axes.length < 2) return 0

  return axes.some((axis) => isVisible(now, look, axis)) ? look.barSize : 0
}

export const trackOf = (now: Now, look: Look, axis: Axis): number =>
  Math.max(0, viewportOf(now.size, axis) - cornerOf(now, look) - Math.trunc(look.barSize / 5) * 2)

const ratioOf = (size: Handle.Size, axis: Axis): number =>
  contentOf(size, axis) === 0 ? 0 : Math.min(1, viewportOf(size, axis) / contentOf(size, axis))

export const thumbOf = (now: Now, look: Look, axis: Axis): number =>
  Math.min(
    trackOf(now, look, axis),
    Math.max(minThumb, trackOf(now, look, axis) * ratioOf(now.size, axis)),
  )

const fractionOf = (now: Now, axis: Axis): number =>
  overflows(now.size, axis)
    ? Math.min(1, Math.max(0, now.position[axis] / maxScroll(now.size, axis)))
    : 0

export const offsetOf = (now: Now, look: Look, axis: Axis): number =>
  (trackOf(now, look, axis) - thumbOf(now, look, axis)) * fractionOf(now, axis)

export const draggedTo = (now: Now, look: Look, drag: Drag, pointer: number): number => {
  const room = trackOf(now, look, drag.axis) - thumbOf(now, look, drag.axis)
  const perPixel = room === 0 ? 0 : maxScroll(now.size, drag.axis) / room

  return Math.min(
    maxScroll(now.size, drag.axis),
    Math.max(0, drag.scroll + (pointer - drag.pointer) * perPixel),
  )
}

const isAtStart = (position: Position, axis: Axis): boolean => position[axis] === 0

const isAtEnd = (size: Handle.Size, position: Position, axis: Axis): boolean =>
  position[axis] - maxScroll(size, axis) >= -1

const edges: ReadonlyArray<readonly [Axis, Edge, Edge]> = [
  ["y", "top", "bottom"],
  ["x", "left", "right"],
]

export const reached = (
  size: Handle.Size,
  before: Position,
  after: Position,
): ReadonlyArray<Edge> =>
  edges.flatMap(([axis, start, end]) => [
    ...(isAtStart(after, axis) && !isAtStart(before, axis) ? [start] : []),
    ...(isAtEnd(size, after, axis) && !isAtEnd(size, before, axis) ? [end] : []),
  ])
