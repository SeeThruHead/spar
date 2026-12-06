import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Excluded } from "./ExcludeKit.tsx"

const day = (name: string) => screen.getByRole("button", { name })

const tabbed = () =>
  screen.getAllByRole("button").find((button) => button.tabIndex === 0) ?? document.body

const wednesday = "Wednesday, November 11, 2026"

describe("a calendar's excluded days", () => {
  it.live("can be reached by the keyboard but never picked", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Excluded)
      yield* Testing.find("grid", "November 2026")
      expect(day(wednesday).getAttribute("aria-disabled")).toBe("true")
      expect(day("Tuesday, November 10, 2026").getAttribute("aria-disabled")).toBeNull()

      fireEvent.click(day(wednesday))
      fireEvent.keyDown(tabbed(), { key: "ArrowRight" })
      yield* Testing.eventually(() => expect(tabbed().getAttribute("aria-label")).toBe(wednesday))
      expect(screen.getByLabelText("Picked").textContent).toBe("2026-11-10")

      fireEvent.keyDown(tabbed(), { key: "ArrowRight" })
      fireEvent.keyDown(tabbed(), { key: "ArrowRight" })
      yield* Testing.click("button", "Friday, November 13, 2026")
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Picked").textContent).toBe("2026-11-13"),
      )
    }),
  )
})
