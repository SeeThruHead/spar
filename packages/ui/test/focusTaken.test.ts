import { describe, expect, it } from "@effect/vitest"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Naming } from "./FocusKit.tsx"

const focusedAsItAppears = (id: string) =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const watching = new MutationObserver(() => document.getElementById(id)?.focus())

      watching.observe(document.body, { childList: true, subtree: true })

      return watching
    }),
    (watching) => Effect.sync(() => watching.disconnect()),
  )

describe("the first focus of a dialog", () => {
  it.live("is not taken back from a field someone is already in", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Naming)
      yield* focusedAsItAppears("naming-field")
      yield* Testing.click("button", "Name it")
      yield* Testing.find("dialog", "Name")
      yield* Effect.sleep("50 millis")
      expect(document.activeElement?.id).toBe("naming-field")
    }).pipe(Effect.scoped),
  )
})
