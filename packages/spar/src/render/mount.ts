import { Effect, Layer } from "effect"
import { Frame } from "./internal/frame.ts"
import { clearedAfter, drawnOn, pageIn, runOn } from "./internal/mounting.ts"
import { live } from "./internal/rendererIn.ts"
import { child } from "./internal/viewParts.ts"
import * as Renderer from "./Renderer.ts"
import type { Mountable } from "./View.ts"

type Options<R, LayerError> = {
  readonly target: HTMLElement
  readonly layer: Layer.Layer<NoInfer<Exclude<R, Frame>>, LayerError>
}

export const mount = <R = never, LayerError = never>(
  component: Mountable<Readonly<Record<string, never>>, never, R>,
  { target, layer }: Options<R, LayerError>,
): Effect.Effect<never, LayerError> => {
  const app = Effect.flatMap(
    Effect.all({ scope: Effect.scope, renderer: live }),
    ({ scope, renderer }) => {
      const page = pageIn(renderer, scope, undefined)

      return child(component, {}).pipe(
        drawnOn(page),
        Effect.andThen(clearedAfter(page)),
        runOn(page),
        Effect.andThen(Effect.never),
      )
    },
  )

  return app.pipe(Effect.provide(Layer.merge(layer, Renderer.dom(target))), Effect.scoped)
}
