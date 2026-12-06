import { describe, expect, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { sameDayIn } from "../src/days.ts"
import { Paged } from "./PageKit.tsx"

const shown = (label: string) => screen.getByLabelText(label).textContent

describe("a calendar's page", () => {
  it("keeps the day of the month, or the month's last day", () => {
    expect(sameDayIn("2026-08", "2026-03-15")).toBe("2026-08-15")
    expect(sameDayIn("2026-02", "2026-01-31")).toBe("2026-02-28")
    expect(sameDayIn("2025-11", "2026-01-10")).toBe("2025-11-10")
  })

  it.live("follows a page its owner holds, asks it to turn, and starts where it is told", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Paged)
      yield* Testing.eventually(() => expect(shown("Title")).toBe("March 2026"))
      expect(shown("Ranged")).toBe("January 2027")

      yield* Testing.click("button", "Next month")
      yield* Testing.eventually(() =>
        expect([shown("Title"), shown("Asked")]).toEqual(["April 2026", "2026-04 press"]),
      )
      yield* Testing.click("button", "August")
      yield* Testing.eventually(() => expect(shown("Title")).toBe("August 2026"))
      yield* Testing.click("button", "Previous month")
      yield* Testing.eventually(() => expect(shown("Asked")).toBe("2026-07 press"))
    }),
  )
})
