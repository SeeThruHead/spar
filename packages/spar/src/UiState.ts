import { Context, Effect, Function, Option, Scope } from "effect"
import type { Schema } from "effect"
import { write } from "./render/build/action.ts"
import type { UiWrite } from "./render/build/action.ts"
import { Backing, backedBy, map } from "./render/build/reactive.ts"
import type { Backed, Derived, Reactive } from "./render/build/reactive.ts"
import { writeTo } from "./internal/written.ts"
import * as Timeline from "./render/Timeline.ts"
import * as Internal from "./internal/uiTree.ts"
import { ViewScope, pathOf } from "./render/build/place.ts"

export { Snapshot } from "./internal/uiTree.ts"
export type { Path } from "./internal/uiTree.ts"

export type UiState<A> = Backed<A, Internal.Kept<A>>

export type Write = UiWrite

export const make = <A, Encoded>(
  name: string,
  schema: Schema.Codec<A, Encoded>,
  initial: NoInfer<A>,
): Effect.Effect<UiState<A>, never, ViewScope> =>
  Effect.flatMap(Effect.context<ViewScope>(), (context) => {
    const mounted = Context.get(context, ViewScope)
    const tree = Context.get(context, Internal.UiTree)
    const { place, fresh } = tree.enter(mounted, () => pathOf(mounted))
    const held = Effect.sync(() =>
      backedBy<A, Internal.Kept<A>>(tree.hold(place, name, schema, initial)),
    )
    if (!fresh) return held

    return Effect.andThen(
      Scope.addFinalizer(
        mounted.scope,
        Effect.sync(() => tree.leave(place)),
      ),
      held,
    )
  })

const valueOf = <A>(self: Reactive<A>): Derived<A> => map(self, Function.identity)

export { valueOf as value }

const written = <A>(self: UiState<A>, next: () => A): Write => {
  const kept = self[Backing]

  return write(
    Effect.suspend(() => {
      const value = next()
      if (Object.is(kept.read(), value)) return Effect.void

      return Effect.andThen(
        writeTo(kept, "set", value),
        Timeline.note("ui", `${kept.path.join(" / ")} . ${kept.name}`, () =>
          Option.getOrNull(kept.encoded()),
        ),
      )
    }),
  )
}

export const set: {
  <A>(value: A): (self: UiState<A>) => Write
  <A>(self: UiState<A>, value: A): Write
} = Function.dual(2, <A>(self: UiState<A>, value: A): Write => written(self, () => value))

export const update: {
  <A>(f: (value: A) => A): (self: UiState<A>) => Write
  <A>(self: UiState<A>, f: (value: A) => A): Write
} = Function.dual(2, <A>(self: UiState<A>, f: (value: A) => A): Write =>
  written(self, () => f(self[Backing].read())),
)
