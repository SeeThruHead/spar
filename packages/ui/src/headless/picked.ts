import { Effect, Schema } from "effect"
import { Held, Reactive, UiState } from "spar"
import type { Action } from "spar"

export type Picked = {
  readonly first: string
  readonly has: (value: string) => boolean
}

export const ignored = (): Action => []

export const one = (value: string): Picked => ({ first: value, has: (each) => each === value })

export const spanning = (from: string, to: string): Picked => ({
  first: from,
  has: (each) => from !== "" && each >= from && each <= to,
})

export const among = (values: ReadonlyArray<string>): Picked => ({
  first: values.toSorted()[0] ?? "",
  has: (each) => values.includes(each),
})

export const Span = Schema.Struct({ start: Schema.String, end: Schema.String })

export type Span = typeof Span.Type

export const noSpan: Span = { start: "", end: "" }

export const ordered = (first: string, second: string): Span =>
  first <= second ? { start: first, end: second } : { start: second, end: first }

const Picking = Schema.Struct({ from: Schema.String, to: Schema.String })

const notPicking = { from: "", to: "" }

type Holding<A> = {
  readonly value: Reactive.Reactive<A>
  readonly ask: (next: A, reason: Held.Reason) => Action
}

export const pickingSpan = Effect.fnUntraced(function* (held: Holding<Span>) {
  const picking = yield* UiState.make("picking", Picking, notPicking)
  const seen = yield* Reactive.zip(picking, held.value)
  const onPick = (value: string): Action =>
    Effect.map(picking.get, ({ from }) =>
      from === ""
        ? UiState.set(picking, { from: value, to: value })
        : [UiState.set(picking, notPicking), held.ask(ordered(from, value), "choose")],
    )
  const onSeen = (value: string): Action =>
    Effect.map(picking.get, ({ from, to }) =>
      from === "" || to === value ? [] : UiState.set(picking, { from, to: value }),
    )
  const span = Reactive.map(seen, ([{ from, to }, value]) =>
    from === "" ? value : ordered(from, to),
  )

  return { onPick, onSeen, picked: Reactive.map(span, ({ start, end }) => spanning(start, end)) }
})

export const toggled = (values: ReadonlyArray<string>, value: string): ReadonlyArray<string> =>
  values.includes(value) ? values.filter((each) => each !== value) : [...values, value].toSorted()
