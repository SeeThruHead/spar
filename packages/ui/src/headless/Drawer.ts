import { Effect, Queue, Stream } from "effect"
import { Part, Reactive } from "spar"
import type { Action, Held } from "spar"
import * as Dialog from "./Dialog.ts"

export { Dialog as Drawer, make } from "./Dialog.ts"

export type Side = "bottom" | "left" | "right" | "top"

type Point = { readonly clientX: number; readonly clientY: number }

type Swipe = { readonly from: number | null; readonly offset: number }

type Move = { readonly kind: "down" | "move" | "up"; readonly at: number }

const still: Swipe = { from: null, offset: 0 }

const enough = 80

const isDown = (side: Side): boolean => side === "bottom" || side === "top"

const sign = (side: Side): number => (side === "bottom" || side === "right" ? 1 : -1)

const along = (side: Side, point: Point): number => (isDown(side) ? point.clientY : point.clientX)

export const pulled = (side: Side, from: number, to: number): number =>
  Math.max((to - from) * sign(side), 0)

const swiped =
  (side: Side) =>
  (swipe: Swipe, { kind, at }: Move): Swipe => {
    if (kind === "down") return { from: at, offset: 0 }
    if (kind === "up" || swipe.from === null) return still

    return { from: swipe.from, offset: pulled(side, swipe.from, at) }
  }

const shiftOf = (side: Side, offset: number): string | null => {
  if (offset === 0) return null

  const by = `${offset * sign(side)}px`

  return isDown(side) ? `translateY(${by})` : `translateX(${by})`
}

const held = (event: PointerEvent & { readonly currentTarget: HTMLElement }): Action => {
  const { currentTarget, pointerId } = event

  return Effect.ignore(
    Effect.try({
      try: () => currentTarget.setPointerCapture(pointerId),
      catch: () => "the pointer is gone" as const,
    }),
  )
}

export const popup = Effect.fnUntraced(function* (options: {
  readonly id: string
  readonly side: Side
  readonly onClose: (reason: Held.Reason) => Action
}) {
  const dialog = yield* Dialog.popup(options)
  const moves = yield* Queue.unbounded<Move>()
  const swipe = yield* Reactive.fromStream(
    still,
    Stream.fromQueue(moves).pipe(Stream.scan(() => still, swiped(options.side))),
  )
  const told = (kind: Move["kind"], event: Point): Action =>
    Effect.asVoid(Queue.offer(moves, { kind, at: along(options.side, event) }))
  const letGo = (event: Point): Action =>
    Effect.map(swipe.get, ({ from }) =>
      from !== null && pulled(options.side, from, along(options.side, event)) > enough
        ? options.onClose("press")
        : [],
    )
  const onUp = (event: PointerEvent): Action => [letGo(event), told("up", event)]

  return {
    ...dialog,
    place: Part.make({
      "data-side": options.side,
      style: { transform: Reactive.map(swipe, ({ offset }) => shiftOf(options.side, offset)) },
    }),
    grip: Part.make({
      onPointerdown: (event) => [held(event), told("down", event)],
      onPointermove: (event) => told("move", event),
      onPointerup: onUp,
      onPointercancel: onUp,
    }),
  }
})
