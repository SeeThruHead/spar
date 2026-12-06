import { Effect, Option, Schema } from "effect"
import { Events, Form, Held, Part, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { captured } from "./pointer.ts"
import type { Pressed } from "./pointer.ts"
import { fractionOf, isSame, keyedTo, nearestTo, placed, valueAt, within } from "./sliding.ts"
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

type Now = { readonly values: ReadonlyArray<number>; readonly bounds: Bounds }

const valueOf = (values: ReadonlyArray<number>, index: number, now: Bounds): number =>
  values[index] ?? now.min

export const make = Effect.fnUntraced(function* (options: {
  readonly bounds: Reactive.Reactive<Bounds>
  readonly value: Held.Given<ReadonlyArray<number>> | null
  readonly initial?: ReadonlyArray<number>
  readonly labels?: ReadonlyArray<string>
  readonly orientation?: Orientation
  readonly minRange?: number
  readonly pushOnOverlap?: boolean
  readonly disabled?: boolean
}) {
  const { bounds, orientation = "horizontal", disabled = false } = options
  const gapIn = (now: Bounds) => ({
    minRange: options.minRange ?? now.step,
    push: options.pushOnOverlap ?? true,
  })
  const first = yield* bounds.get
  const held = yield* Held.make(
    "values",
    Schema.Array(Schema.Finite),
    options.initial ?? [first.min],
    options.value,
  )
  const dragging = yield* UiState.make("dragging", Schema.Int, -1)
  const both = yield* Reactive.zip(held.value, bounds)
  const current = Effect.map(both.get, ([values, now]): Now => ({
    values: within(values, now),
    bounds: now,
  }))
  const movedTo = (index: number, next: number, reason: Held.Reason): Action =>
    Effect.map(current, ({ values, bounds: now }) => {
      const after = placed(values, index, next, now, gapIn(now))

      return isSame(values, after) ? [] : held.ask(after, reason)
    })
  const keyed =
    (index: number) =>
    (event: KeyboardEvent): Action =>
      Effect.map(current, ({ values, bounds: now }) =>
        Option.match(keyedTo(event.key, valueOf(values, index, now), now), {
          onNone: () => [],
          onSome: (next) => [Events.cancel(event), movedTo(index, next, "key")],
        }),
      )
  const pressed = (event: Pressed): Action => {
    const along = fractionAt(event, orientation)

    return Effect.map(current, ({ values, bounds: now }) => {
      const at = valueAt(along, now)
      const index = nearestTo(values, at)

      return [captured(event), UiState.set(dragging, index), movedTo(index, at, "press")]
    })
  }
  const dragged = (event: Pressed): Action => {
    const along = fractionAt(event, orientation)

    return Effect.map(Effect.zip(dragging.get, bounds.get), ([index, now]) =>
      index < 0 ? [] : movedTo(index, valueAt(along, now), "press"),
    )
  }
  const letGo = (): Action => UiState.set(dragging, -1)

  return {
    values: Reactive.map(both, ([values, now]) => within(values, now)),
    fraction: (index: number) =>
      Reactive.map(both, ([values, now]) =>
        fractionOf(valueOf(within(values, now), index, now), now),
      ),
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
        "aria-valuemin": Reactive.map(bounds, ({ min }) => min),
        "aria-valuemax": Reactive.map(bounds, ({ max }) => max),
        "aria-valuenow": Reactive.map(both, ([values, now]) =>
          valueOf(within(values, now), index, now),
        ),
        "aria-orientation": orientation,
        "aria-disabled": disabled ? true : null,
        "data-dragging": Reactive.map(dragging, (now) => (now === index ? "" : null)),
        ...(disabled ? {} : { onKeydown: keyed(index) }),
      }),
  }
})
