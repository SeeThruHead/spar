import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { clamped, isAllowed } from "../src/days.ts"
import { BoundedDay, BoundedRange } from "./BoundsKit.tsx"

const bounds = { earliest: "2026-11-24", latest: "2026-12-05" }

const day = (name: string) => screen.getByRole("button", { name })

const isDisabled = (name: string) => day(name).getAttribute("aria-disabled")

const isSelected = (name: string) => day(name).parentElement?.getAttribute("aria-selected")

const monthButton = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name })

const keyOnFocus = (name: string) =>
  Effect.sync(() => fireEvent.keyDown(document.activeElement ?? document.body, { key: name }))

const focusedDay = () => document.activeElement?.getAttribute("aria-label")

const picked = () => screen.getByLabelText("Picked day").textContent

describe("bounds", () => {
  it("keeps a day between the earliest and the latest, and allows any day with neither", () => {
    expect(
      ["2026-11-20", "2026-11-24", "2026-11-30", "2026-12-05", "2026-12-06"].map((iso) =>
        clamped(iso, bounds),
      ),
    ).toEqual(["2026-11-24", "2026-11-24", "2026-11-30", "2026-12-05", "2026-12-05"])
    expect(clamped("2026-11-20", { latest: "2026-11-10" })).toBe("2026-11-10")
    expect(clamped("2026-11-20", { earliest: "2026-11-30" })).toBe("2026-11-30")
    expect([isAllowed("2026-11-23", bounds), isAllowed("2026-11-24", bounds)]).toEqual([
      false,
      true,
    ])
    expect(isAllowed("1970-01-01", {})).toBe(true)
  })
})

describe("a calendar with an earliest and a latest day", () => {
  it.live("opens inside them, disables the days outside and keeps moves and months inside", () =>
    Effect.gen(function* () {
      yield* Testing.mount(BoundedDay)
      yield* Testing.find("grid", "November 2026")

      const first = "Tuesday, November 24, 2026"

      expect(day(first).getAttribute("tabindex")).toBe("0")
      expect([isDisabled("Monday, November 23, 2026"), isDisabled(first)]).toEqual(["true", null])
      expect([monthButton("Previous month").disabled, monthButton("Next month").disabled]).toEqual([
        true,
        false,
      ])

      yield* Effect.sync(() => day(first).focus())
      yield* keyOnFocus("ArrowLeft")
      yield* Testing.eventually(() => expect(focusedDay()).toBe(first))
      yield* keyOnFocus("ArrowDown")
      yield* Testing.eventually(() => expect(focusedDay()).toBe("Tuesday, December 1, 2026"))
      yield* keyOnFocus("ArrowDown")
      yield* Testing.eventually(() => expect(focusedDay()).toBe("Saturday, December 5, 2026"))
      yield* Testing.find("grid", "December 2026")
      expect([monthButton("Previous month").disabled, monthButton("Next month").disabled]).toEqual([
        false,
        true,
      ])

      yield* Testing.click("button", "Previous month")
      yield* Testing.find("grid", "November 2026")
      expect(day(first).getAttribute("tabindex")).toBe("0")

      yield* Testing.click("button", "Monday, November 23, 2026")
      expect(picked()).toBe("2026-11-20")
      yield* Testing.click("button", "Monday, November 30, 2026")
      yield* Testing.eventually(() => expect(picked()).toBe("2026-11-30"))

      yield* Testing.click("button", "Next month")
      yield* Testing.find("grid", "December 2026")
      expect(day("Saturday, December 5, 2026").getAttribute("tabindex")).toBe("0")
    }),
  )

  it.live("a range shows and picks only days inside them", () =>
    Effect.gen(function* () {
      yield* Testing.mount(BoundedRange)
      yield* Testing.find("grid", "November 2026")
      yield* Testing.click("button", "Tuesday, November 24, 2026")

      yield* Effect.sync(() => fireEvent.pointerEnter(day("Monday, November 23, 2026")))
      expect(isSelected("Monday, November 23, 2026")).toBe("false")
      yield* Effect.sync(() => fireEvent.pointerEnter(day("Friday, November 27, 2026")))
      yield* Testing.eventually(() =>
        expect(isSelected("Thursday, November 26, 2026")).toBe("true"),
      )

      yield* Testing.click("button", "Saturday, November 28, 2026")
      yield* Testing.click("button", "Friday, November 27, 2026")
      yield* Testing.eventually(() => expect(isSelected("Tuesday, November 24, 2026")).toBe("true"))
      expect([
        isSelected("Saturday, November 28, 2026"),
        isSelected("Monday, November 23, 2026"),
      ]).toEqual(["false", "false"])
    }),
  )
})
