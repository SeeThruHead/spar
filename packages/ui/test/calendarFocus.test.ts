import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Excluded } from "./ExcludeKit.tsx"
import { Levels } from "./LevelKit.tsx"

const button = (name: string) => screen.getByRole("button", { name })

const focusThenRight = (name: string) =>
  Effect.sync(() => {
    button(name).focus()
    fireEvent.keyDown(button(name), { key: "ArrowRight" })
  })

const focused = () => document.activeElement?.getAttribute("aria-label")

describe("a focused day or period", () => {
  it.live("is where the arrows move from, whatever moved focus there", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Excluded)
      yield* Testing.find("grid", "November 2026")

      yield* focusThenRight("Friday, November 20, 2026")
      yield* Testing.eventually(() => expect(focused()).toBe("Saturday, November 21, 2026"))

      yield* Effect.sync(() => button("Tuesday, December 1, 2026").focus())
      yield* Effect.sleep("20 millis")
      expect(button("Saturday, November 21, 2026").tabIndex).toBe(0)
      expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("November 2026")
    }),
  )

  it.live("in a month grid too", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Levels())
      yield* Testing.find("button", "May 2026")

      yield* focusThenRight("May 2026")
      yield* Testing.eventually(() => expect(document.activeElement?.textContent).toBe("Jun"))
    }),
  )
})
