import { Context, Effect, Layer, Option, Scope } from "effect"
import { UiTree } from "./uiTree.ts"
import { child, component, viewOf } from "../render/internal/viewParts.ts"
import { RowKey, ViewScope, labelled, pathOf } from "../render/internal/viewScope.ts"
import type { Component, Mountable } from "../render/View.ts"

const placeOf = (parent: ReadonlyArray<string>, taken: string, mark: string): string =>
  [...parent, taken.replace(` ${mark}`, "")].join(" / ")

export const within =
  <Provided, EL, RL>(layerAt: (place: string) => Layer.Layer<Provided, EL, RL>, mark: string) =>
  <Props, E = never, R = never, ViewProps = never>(
    self: Mountable<Props, E, R, ViewProps>,
  ): Component<Props, E | EL, Exclude<R, Provided | Scope.Scope> | RL, ViewProps> =>
    component(viewOf(self), (props) =>
      Effect.flatMap(Effect.context<Scope.Scope>(), (context) => {
        const scope = Context.get(context, Scope.Scope)
        const tree = Context.get(context, UiTree)
        const parent = Option.match(Context.getOption(context, ViewScope), {
          onNone: () => [],
          onSome: pathOf,
        })
        const label = labelled(viewOf(self).displayName, Context.get(context, RowKey))
        const { place } = tree.enter({}, () => [...parent, `${label} ${mark}`])

        return Scope.addFinalizer(
          scope,
          Effect.sync(() => tree.leave(place)),
        ).pipe(
          Effect.andThen(
            Layer.buildWithScope(
              layerAt(placeOf(parent, place.path.slice(parent.length).join(""), mark)),
              scope,
            ),
          ),
          Effect.flatMap((built) =>
            Effect.provide(child(self, props), Context.add(built, Scope.Scope, scope)),
          ),
        )
      }),
    )
