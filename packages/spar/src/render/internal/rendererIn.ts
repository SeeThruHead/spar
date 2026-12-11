import { Effect } from "effect"
import type { Scope } from "effect"
import { Renderer } from "../Renderer.ts"
import { RendererKind } from "./rendererKinds.ts"
import type { Html, Live } from "../Renderer.ts"

export const live: Effect.Effect<Live, never, Renderer> = Effect.filterOrElse(
  Effect.service(Renderer),
  RendererKind.$is("Live"),
  () =>
    Effect.die(
      new Error(
        "App.mount and App.hydrate draw into a page, a document or a terminal: give them Renderer.dom, Renderer.into or a terminal layer, not Renderer.html",
      ),
    ),
)

const html: Effect.Effect<Html, never, Renderer> = Effect.filterOrElse(
  Effect.service(Renderer),
  RendererKind.$is("Html"),
  () =>
    Effect.die(
      new Error(
        "Server.render draws a page as text: give it Renderer.html in its layer, not a renderer that draws into a document",
      ),
    ),
)

export const drawn = (child: unknown): Effect.Effect<string, never, Renderer | Scope.Scope> =>
  Effect.flatMap(html, (renderer) => renderer.draw(child))
