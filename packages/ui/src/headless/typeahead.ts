import { Array, Duration, Effect, FiberHandle, Option, Ref } from "effect"
import type { Action } from "spar"

const forgotten = Duration.millis(600)

const isTyped = (event: KeyboardEvent): boolean =>
  event.key.length === 1 && event.key !== " " && !(event.ctrlKey || event.metaKey || event.altKey)

const rotated = <A>(all: ReadonlyArray<A>, from: number): ReadonlyArray<A> => [
  ...all.slice(from),
  ...all.slice(0, from),
]

export const foundFrom = (
  labels: ReadonlyArray<string>,
  typed: string,
  index: number,
): Option.Option<number> => {
  const from = typed.length === 1 ? index + 1 : index

  return Option.map(
    Array.findFirstIndex(rotated(labels, from), (label) =>
      label.toLowerCase().startsWith(typed.toLowerCase()),
    ),
    (offset) => (from + offset) % labels.length,
  )
}

const continued = (
  labels: ReadonlyArray<string>,
  typed: string,
  key: string,
  index: number,
): string => (Option.isSome(foundFrom(labels, typed, index)) ? typed : key)

export const typeahead = Effect.fnUntraced(function* (
  labels: ReadonlyArray<string>,
  go: (index: number) => Action,
) {
  const typed = yield* Ref.make("")
  const forgetting = yield* FiberHandle.make<void>()
  const forget = Effect.andThen(Effect.sleep(forgotten), Ref.set(typed, ""))

  return (event: KeyboardEvent, index: number): Action => {
    if (!isTyped(event)) return []

    return Effect.gen(function* () {
      const before = yield* Ref.get(typed)
      const now = continued(labels, before + event.key, event.key, index)

      yield* Ref.set(typed, now)
      yield* FiberHandle.run(forgetting, forget)

      return Option.match(foundFrom(labels, now, index), { onNone: () => [], onSome: go })
    })
  }
})
