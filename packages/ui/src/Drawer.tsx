import { Effect, Queue, Stream, pipe } from "effect"
import type { Scope } from "effect"
import { Events, Handle, Overlay, Props, Reactive, View } from "spar"
import type { Action, Element } from "spar"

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

export const Drawer = <R = never,>(
  frame: { readonly id: string; readonly title: string; readonly side: Side },
  content: Effect.Effect<Element, never, R | Scope.Scope>,
) =>
  pipe(
    Effect.fn("Drawer")(
      function* ({ onClose }: { readonly onClose: Action }) {
        const close = yield* Handle.make
        const moves = yield* Queue.unbounded<Move>()
        const swipe = yield* Reactive.fromStream(
          still,
          Stream.fromQueue(moves).pipe(Stream.scan(() => still, swiped(frame.side))),
        )
        const told = (kind: Move["kind"], event: Point): Action =>
          Effect.asVoid(Queue.offer(moves, { kind, at: along(frame.side, event) }))
        const letGo = (event: Point): Action =>
          Effect.map(swipe.get, ({ from }) =>
            from !== null && pulled(frame.side, from, along(frame.side, event)) > enough
              ? onClose
              : [],
          )

        yield* Overlay.modal({ onDismiss: onClose, initialFocus: close })

        return {
          ...frame,
          close,
          onClose,
          offset: Reactive.map(swipe, ({ offset }) => offset),
          content: yield* content,
          onDown: (event: PointerEvent & { readonly currentTarget: HTMLElement }) => [
            held(event),
            told("down", event),
          ],
          onMove: (event: PointerEvent) => told("move", event),
          onUp: (event: PointerEvent) => [letGo(event), told("up", event)],
        }
      },
      Effect.map(
        View.of((props) => (
          <div class="spar-backdrop spar-drawer-backdrop" onClick={props.onClose}>
            <div
              class="spar-drawer"
              data-side={props.side}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${props.id}-title`}
              style={{ transform: shiftOf(props.side, props.offset) }}
              onClick={Events.stop([])}
            >
              <div
                class="spar-drawer-grip"
                onPointerdown={props.onDown}
                onPointermove={props.onMove}
                onPointerup={props.onUp}
                onPointercancel={props.onUp}
              >
                <h2 id={`${props.id}-title`}>{props.title}</h2>
              </div>
              {props.content}
              <button
                ref={props.close}
                type="button"
                class="spar-button spar-quiet"
                onClick={props.onClose}
              >
                Close
              </button>
            </div>
          </div>
        )),
      ),
      Props.of({ onClose: Props.Action }),
    ),
    View.portal,
  )
