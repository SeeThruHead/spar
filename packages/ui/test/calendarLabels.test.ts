import { describe, expect, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Labeled } from "./LabelKit.tsx"

describe("a calendar's day labels", () => {
  it.live("name each day the way the owner formats it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Labeled)
      yield* Testing.find("button", "26 November 2026")
      expect(screen.getAllByRole("button")[0]?.getAttribute("aria-label")).toBe("1 November 2026")
    }),
  )
})
