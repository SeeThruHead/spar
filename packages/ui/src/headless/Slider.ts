import { Effect, Option, Schema } from "effect"
import { Events, Form, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { captured } from "./pointer.ts"
import type { Pressed } from "./pointer.ts"
import { fractionOf, isSame, keyedTo, nearestTo, placed, valueAt } from "./sliding.ts"
import type { Bounds } from "./sliding.ts"

export type { Bounds } from "./sliding.ts"

export type Orientation = "horizontal" | "vertical"

export const input = (id: string, field: Form.Field<string>, bounds: Bounds): Part.InputPart =>
  Part.forInput({
    id,
    type: "range",
    min: String(bounds.min),
    max: String(bounds.max),
    step: String(bounds.step),
    "aria-describedby": `${id}-problem`,
    ...Form.text(field),
  })

export const shown = (id: string): Part.Part => Part.make({ for: id })

const fractionAt = (event: Pressed, orientation: Orientation): number => {
  const box = event.currentTarget.getBoundingClientRect()
  const along =
    orientation === "vertical"
      ? (box.bottom - event.clientY) / Math.max(box.height, 1)
      : (event.clientX - box.left) / Math.max(box.width, 1)

  return Math.min(1, Math.max(0, along))
}

export const make = Effect.fnUntraced(function* (options: {
  readonly bounds: Bounds
  readonly value: Held.Given<ReadonlyArray<number>> | null
  readonly initial?: ReadonlyArray<number>
  readonly labels?: ReadonlyArray<string>
  readonly orientation?: Orientation
  readonly minRange?: number
  readonly pushOnOverlap?: boolean
  readonly disabled?: boolean
}) {
  const { bounds, orientation = "horizontal", disabled = false } = options
  const gap = { minRange: options.minRange ?? bounds.step, push: options.pushOnOverlap ?? true }
  const held = yield* Held.make(
    "values",
    Schema.Array(Schema.Finite),
    options.initial ?? [bounds.min],
    options.value,
  )
  const dragging = yield* UiState.make("dragging", Schema.Int, -1)
  const valueOf = (values: ReadonlyArray<number>, index: number): number =>
    values[index] ?? bounds.min
  const movedTo = (index: number, next: number, reason: Held.Reason): Action =>
    Effect.map(held.get, (now) => {
      const values = placed(now, index, next, bounds, gap)

      return isSame(now, values) ? [] : held.ask(values, reason)
    })
  const keyed =
    (index: number) =>
    (event: KeyboardEvent): Action =>
      Effect.map(held.get, (now) =>
        Option.match(keyedTo(event.key, valueOf(now, index), bounds), {
          onNone: () => [],
          onSome: (next) => [Events.cancel(event), movedTo(index, next, "key")],
        }),
      )
  const pressed = (event: Pressed): Action => {
    const at = valueAt(fractionAt(event, orientation), bounds)

    return Effect.map(held.get, (now) => {
      const index = nearestTo(now, at)

      return [captured(event), UiState.set(dragging, index), movedTo(index, at, "press")]
    })
  }
  const dragged = (event: Pressed): Action => {
    const at = valueAt(fractionAt(event, orientation), bounds)

    return Effect.map(dragging.get, (index) => (index < 0 ? [] : movedTo(index, at, "press")))
  }
  const letGo = (): Action => UiState.set(dragging, -1)

  return {
    values: held.value,
    fraction: (index: number) =>
      Reactive.map(held.value, (values) => fractionOf(valueOf(values, index), bounds)),
    track: Part.make({
      "data-orientation": orientation,
      "aria-disabled": disabled ? true : null,
      ...(disabled
        ? {}
        : {
            onPointerdown: pressed,
            onPointermove: dragged,
            onPointerup: letGo,
            onPointercancel: letGo,
          }),
    }),
    thumb: (index: number) =>
      Part.make({
        role: "slider",
        tabIndex: disabled ? -1 : 0,
        "aria-label": options.labels?.[index] ?? null,
        "aria-valuemin": bounds.min,
        "aria-valuemax": bounds.max,
        "aria-valuenow": Reactive.map(held.value, (values) => valueOf(values, index)),
        "aria-orientation": orientation,
        "aria-disabled": disabled ? true : null,
        "data-dragging": Reactive.map(dragging, (now) => (now === index ? "" : null)),
        ...(disabled ? {} : { onKeydown: keyed(index) }),
      }),
  }
})
