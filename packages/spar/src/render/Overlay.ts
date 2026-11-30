import { Effect, Function, Option, Predicate, Stream, SubscriptionRef } from "effect"
import type { Schema } from "effect"
import * as Handle from "./Handle.ts"
import type { Action } from "./internal/action.ts"
import * as Dom from "./internal/dom.ts"
import { Frame, OverlayLayer } from "./internal/frame.ts"
import { HandleTypeId, withNode } from "./internal/handle.ts"
import { events, listen } from "./internal/listen.ts"
import type { Source } from "./internal/listen.ts"
import { fromStream, map } from "./internal/reactive.ts"
import type { Reactive } from "./internal/reactive.ts"
import { ViewScope } from "./internal/viewScope.ts"
import * as Props from "./internal/props.ts"

export type { OverlayLayer } from "./internal/frame.ts"

export type DismissReason = "escape" | "outside"

export type Dismiss = Action | ((reason: DismissReason) => Action)

const told = (onDismiss: Dismiss, reason: DismissReason): Action =>
  Predicate.isFunction(onDismiss) ? onDismiss(reason) : onDismiss

const isEscape = (event: Event): boolean => event instanceof KeyboardEvent && event.key === "Escape"

const onEscape = (overlays: HTMLElement, layer: HTMLElement, onDismiss: Dismiss) =>
  listen(document, "keydown", (event: Event): Action => {
    if (!isEscape(event)) return []
    if (!Dom.isTopLayer(overlays, layer)) return []

    return told(onDismiss, "escape")
  })

const takeFocus = (layer: HTMLElement, node: Dom.Host): void => {
  if (Dom.holds(layer, document.activeElement)) return

  Dom.focusInPlace(node)
}

const insideAtOnce = (layer: HTMLElement, handle: Handle.Handle): Effect.Effect<void> =>
  Effect.callback((resume) => {
    const watching = new MutationObserver(() =>
      Option.toArray(SubscriptionRef.getUnsafe(handle[HandleTypeId]))
        .filter((node) => Dom.holds(layer, node))
        .forEach((node) => {
          takeFocus(layer, node)
          resume(Effect.void)
        }),
    )

    watching.observe(layer, { childList: true, subtree: true })

    return Effect.sync(() => watching.disconnect())
  })

const nextFrame: Effect.Effect<void> = Effect.callback((resume) => {
  const frame = requestAnimationFrame(() => resume(Effect.void))

  return Effect.sync(() => cancelAnimationFrame(frame))
})

const intoView = (node: Dom.Host): void => {
  if (document.activeElement !== node) return

  Dom.scrollIntoView(node)
}

export const initialFocus = Effect.fnUntraced(function* (handle: Handle.Handle) {
  yield* ViewScope

  const layer = yield* OverlayLayer

  yield* Effect.forkScoped(
    Effect.raceFirst(
      insideAtOnce(layer.element, handle),
      withNode(handle, (node) => takeFocus(layer.element, node)),
    ).pipe(Effect.andThen(nextFrame), Effect.andThen(withNode(handle, intoView))),
    { startImmediately: true },
  )
})

export const modal = Effect.fnUntraced(function* (options: {
  readonly onDismiss: Dismiss
  readonly initialFocus?: Handle.Handle
}) {
  yield* ViewScope

  const frame = yield* Frame
  const layer = yield* OverlayLayer

  yield* Effect.acquireRelease(
    Effect.sync(() => Dom.openModal(frame, layer.element)),
    (restore) => Effect.sync(restore),
  )
  yield* onEscape(frame.overlays, layer.element, options.onDismiss)
  yield* listen(document, "keydown", (event: Event): Action => {
    Dom.keepTabInside(layer.element, event)

    return []
  })
  yield* Option.match(Option.fromNullishOr(options.initialFocus), {
    onNone: () => Effect.forkScoped(Effect.sync(() => takeFocus(layer.element, layer.element))),
    onSome: initialFocus,
  })
})

const anchorNodes = (anchor: Handle.Handle | undefined): ReadonlyArray<Node> =>
  Option.toArray(Option.fromNullishOr(anchor)).flatMap((handle) =>
    Option.toArray(SubscriptionRef.getUnsafe(handle[HandleTypeId])),
  )

const layersFrom = (overlays: HTMLElement, layer: HTMLElement): ReadonlyArray<Element> => {
  const layers = [...overlays.children]

  return layers.slice(layers.indexOf(layer))
}

export const dismissable = Effect.fnUntraced(function* (options: {
  readonly onDismiss: Dismiss
  readonly anchor?: Handle.Handle
}) {
  yield* ViewScope

  const frame = yield* Frame
  const layer = yield* OverlayLayer

  yield* onEscape(frame.overlays, layer.element, options.onDismiss)
  yield* listen(document, "pointerdown", (event: Event): Action => {
    const inside = [...layersFrom(frame.overlays, layer.element), ...anchorNodes(options.anchor)]
    if (inside.some((node) => Dom.holds(node, event.target))) return []

    return told(options.onDismiss, "outside")
  })
})

export type Placement = {
  readonly position: "fixed"
  readonly left: Reactive<string | null>
  readonly right: Reactive<string | null>
  readonly top: Reactive<string | null>
  readonly bottom: Reactive<string | null>
  readonly minWidth: Reactive<string>
  readonly maxWidth: string
  readonly maxHeight: Reactive<string>
}

export const Placement: Schema.declare<Placement> = Props.kind(
  (value): value is Placement =>
    Predicate.hasProperty(value, "position") && Predicate.hasProperty(value, "maxHeight"),
  Props.named("placement"),
)

const corner: Dom.Box = { x: 0, y: 0, width: 0, height: 0 }

const viewportMoves: Source<Event> = {
  add: (listener) => {
    window.addEventListener("resize", listener)
    window.addEventListener("scroll", listener, true)
  },
  remove: (listener) => {
    window.removeEventListener("resize", listener)
    window.removeEventListener("scroll", listener, true)
  },
}

const margin = 8

const spaceBelow = (box: Dom.Box): number => window.innerHeight - (box.y + box.height)

const fitsBelow = (box: Dom.Box): boolean => spaceBelow(box) >= box.y

const room = (box: Dom.Box): number => (fitsBelow(box) ? spaceBelow(box) : box.y)

const spaceRight = (box: Dom.Box): number => window.innerWidth - (box.x + box.width)

const startsLeft = (box: Dom.Box): boolean => box.x <= spaceRight(box)

export type Side = "below" | "beside"

type Placing = Pick<Placement, "left" | "right" | "top" | "bottom" | "minWidth" | "maxHeight">

const goesRight = (box: Dom.Box): boolean => spaceRight(box) >= box.x

const goesDown = (box: Dom.Box): boolean => window.innerHeight - box.y >= box.y + box.height

const heightBeside = (box: Dom.Box): number =>
  goesDown(box) ? window.innerHeight - box.y : box.y + box.height

const besideOf = (box: Reactive<Dom.Box>): Placing => ({
  left: map(box, (now) => (goesRight(now) ? `${now.x + now.width}px` : null)),
  right: map(box, (now) => (goesRight(now) ? null : `${window.innerWidth - now.x}px`)),
  top: map(box, (now) => (goesDown(now) ? `${now.y}px` : null)),
  bottom: map(box, (now) =>
    goesDown(now) ? null : `${window.innerHeight - (now.y + now.height)}px`,
  ),
  minWidth: map(box, () => "0px"),
  maxHeight: map(box, (now) => `${Math.max(heightBeside(now) - margin, 0)}px`),
})

const belowOf = (box: Reactive<Dom.Box>): Placing => ({
  left: map(box, (now) => (startsLeft(now) ? `${Math.max(now.x, margin)}px` : null)),
  right: map(box, (now) => (startsLeft(now) ? null : `${Math.max(spaceRight(now), margin)}px`)),
  top: map(box, (now) => (fitsBelow(now) ? `${now.y + now.height}px` : null)),
  bottom: map(box, (now) => (fitsBelow(now) ? null : `${window.innerHeight - now.y}px`)),
  minWidth: map(box, (now) => `${now.width}px`),
  maxHeight: map(box, (now) => `${Math.max(room(now) - margin, 0)}px`),
})

export const position = Effect.fnUntraced(function* (anchor: Handle.Handle, side: Side = "below") {
  const measured = Effect.map(
    Handle.measure(anchor),
    Option.getOrElse(() => corner),
  )
  const first = yield* measured
  const box = yield* fromStream(
    first,
    Stream.mapEffect(events(viewportMoves, Function.constVoid), () => measured),
  )
  const placement: Placement = {
    position: "fixed",
    ...(side === "beside" ? besideOf(box) : belowOf(box)),
    maxWidth: `calc(100vw - ${margin * 2}px)`,
  }

  return placement
})
