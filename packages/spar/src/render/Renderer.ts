import { Context, Data, Effect, Layer } from "effect"
import * as Dom from "./internal/dom.ts"
import { toHtml } from "./internal/html.ts"
import { RendererKind } from "./internal/rendererKinds.ts"

export type Live = Data.TaggedEnum.Value<RendererKind, "Live">

export type Html = Data.TaggedEnum.Value<RendererKind, "Html">

export class Renderer extends Context.Service<Renderer, RendererKind>()("spar/Renderer") {}

export const dom = (target: HTMLElement): Layer.Layer<Renderer> =>
  Layer.effect(
    Renderer,
    Effect.map(
      Effect.acquireRelease(Effect.sync(Dom.addOverlayRoot), (root) =>
        Effect.sync(() => root.remove()),
      ),
      (overlays) => RendererKind.Live({ target, overlays, inPage: true }),
    ),
  )

export const into = (target: Dom.Host, overlays: Dom.Host): Layer.Layer<Renderer> =>
  Layer.succeed(Renderer, RendererKind.Live({ target, overlays, inPage: false }))

export const html: Layer.Layer<Renderer> = Layer.succeed(
  Renderer,
  RendererKind.Html({ draw: toHtml }),
)
