import { describe, expect, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Spotlight } from "./SpotlightKit.tsx"

describe("a dialog with no close button", () => {
  it.live("sends first focus where it is told", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Spotlight)
      yield* Testing.click("button", "Open")

      const search = yield* Testing.find("textbox", "Search")

      yield* Testing.eventually(() => expect(document.activeElement).toBe(search))
      expect(screen.getByRole("dialog", { name: "Spotlight" })).toBeTruthy()
    }),
  )
})
