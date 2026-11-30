import { Effect, Option } from "effect"
import { write } from "../render/build/action.ts"
import type { UiWrite } from "../render/build/action.ts"
import { Backing } from "../render/build/reactive.ts"
import type { Backed } from "../render/build/reactive.ts"
import * as Timeline from "../render/Timeline.ts"
import type { Kept } from "./uiTree.ts"
import { writeTo } from "./written.ts"

export const uiWrite = <A>(self: Backed<A, Kept<A>>, next: () => A, why?: string): UiWrite => {
  const kept = self[Backing]

  return write(
    Effect.suspend(() => {
      const value = next()
      if (Object.is(kept.read(), value)) return Effect.void

      return Effect.andThen(
        writeTo(kept, "set", value),
        Timeline.note(
          "ui",
          `${kept.path.join(" / ")} . ${kept.name}`,
          () => Option.getOrNull(kept.encoded()),
          why,
        ),
      )
    }),
  )
}
