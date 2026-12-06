import { Effect, FiberHandle, Schema } from "effect"
import type { Duration } from "effect"
import { Handle, Held, Overlay, Part, Props } from "spar"
import type { Action } from "spar"
import type { Name, OpenOptions } from "./disclosure.ts"

export const PreviewCard = Schema.Struct({
  open: Props.Reactive(Schema.Boolean),
  anchor: Props.Handle,
  trigger: Part.Part,
  onStay: Props.Action,
  onLeave: Props.Action,
  onClose: Props.Callback(Held.Reason),
})

export type PreviewCard = typeof PreviewCard.Type

export const make = Effect.fnUntraced(function* (
  options: OpenOptions & {
    readonly openAfter: Duration.Duration
    readonly closeAfter: Duration.Duration
  },
) {
  const held = yield* Held.make("open", Schema.Boolean, false, options.open)
  const anchor = yield* Handle.make
  const waiting = yield* FiberHandle.make<void>()
  const later = Effect.fnUntraced(function* (
    after: Duration.Duration,
    shown: boolean,
    reason: Held.Reason,
  ) {
    yield* Effect.sleep(after)
    yield* held.ask(shown, reason)
  })
  const soon = (after: Duration.Duration, shown: boolean, reason: Held.Reason): Action =>
    Effect.asVoid(FiberHandle.run(waiting, later(after, shown, reason)))
  const onEnter = (reason: Held.Reason): Action => soon(options.openAfter, true, reason)
  const onLeave = (reason: Held.Reason): Action => soon(options.closeAfter, false, reason)

  return {
    open: held.value,
    anchor,
    trigger: Part.make({
      ref: anchor,
      onPointerenter: onEnter("hover"),
      onPointerleave: onLeave("hover"),
      onFocus: onEnter("focus"),
      onBlur: onLeave("focus"),
    }),
    onStay: FiberHandle.clear(waiting),
    onLeave: onLeave("hover"),
    onClose: (reason: Held.Reason): Action => [FiberHandle.clear(waiting), held.ask(false, reason)],
  }
})

const namedAs = (label: Name | undefined) =>
  label === undefined ? {} : { role: "dialog", "aria-label": label }

export const popup = Effect.fnUntraced(function* (
  card: PreviewCard,
  options: { readonly label?: Name } = {},
) {
  const place = yield* Overlay.position(card.anchor)

  yield* Overlay.dismissable({ onDismiss: card.onClose, anchor: card.anchor })

  return Part.make({
    ...namedAs(options.label),
    "data-state": "open",
    style: place,
    onPointerenter: card.onStay,
    onPointerleave: card.onLeave,
  })
})
