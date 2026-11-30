import { Effect, Schema } from "effect"
import { Handle, Held, Overlay, Part, Props } from "spar"
import type { Action } from "spar"
import { Ids } from "../ids.ts"
import type { OpenOptions } from "./disclosure.ts"

export const Tooltip = Schema.Struct({
  id: Schema.String,
  open: Props.Reactive(Schema.Boolean),
  anchor: Props.Handle,
  trigger: Part.Part,
})

export type Tooltip = typeof Tooltip.Type

export const make = Effect.fnUntraced(function* (options: OpenOptions) {
  const ids = yield* Ids
  const id = yield* ids.next
  const held = yield* Held.make("shown", Schema.Boolean, false, options.open)
  const anchor = yield* Handle.make
  const onKey = (event: KeyboardEvent): Action =>
    event.key === "Escape" ? held.ask(false, "escape") : []

  return {
    id,
    open: held.value,
    anchor,
    trigger: Part.make({
      ref: anchor,
      "aria-describedby": id,
      onPointerenter: held.ask(true, "hover"),
      onPointerleave: held.ask(false, "hover"),
      onFocus: held.ask(true, "focus"),
      onBlur: held.ask(false, "focus"),
      onKeydown: onKey,
    }),
  }
})

export const popup = Effect.fnUntraced(function* (tooltip: Pick<Tooltip, "id" | "anchor">) {
  const place = yield* Overlay.position(tooltip.anchor)

  return Part.make({ id: tooltip.id, role: "tooltip", "data-state": "open", style: place })
})
