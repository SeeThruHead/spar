import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { along, focusAt } from "../roving.ts"

export const rover = Effect.fnUntraced(function* (ids: Array.NonEmptyReadonlyArray<string>) {
  const at = yield* UiState.make("at", Schema.String, ids[0])
  const handles = yield* Effect.forEach(ids, () => Handle.make)
  const target = yield* along

  return Array.zip(ids, handles).map(([id, handle], index) => ({
    ref: handle,
    tabIndex: Reactive.map(at, (now) => (now === id ? 0 : -1)),
    onFocus: UiState.set(at, id),
    onKeydown: (event: KeyboardEvent): Action =>
      Option.toArray(target(event.key, index, ids.length)).map((next) => [
        Events.cancel(event),
        focusAt(handles, next),
      ]),
  }))
})
