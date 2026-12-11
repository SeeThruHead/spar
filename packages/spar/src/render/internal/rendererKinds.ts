import { Data } from "effect"
import type { Effect, Scope } from "effect"
import type * as Dom from "./dom.ts"

export type RendererKind = Data.TaggedEnum<{
  Live: {
    readonly target: Dom.Host
    readonly overlays: Dom.Host
    readonly inPage: boolean
  }
  Html: {
    readonly draw: (child: unknown) => Effect.Effect<string, never, Scope.Scope>
  }
}>

export const RendererKind = Data.taggedEnum<RendererKind>()
