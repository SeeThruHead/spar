import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Option } from "effect"
import * as Testing from "spar/testing"
import { gridOf, indexIn, isoWeekOf, movedBy, rowWeek, weekdaysOf } from "../src/days.ts"
import { Weeks } from "./WeekKit.tsx"

const days = () => screen.getAllByRole("button")

const numbers = () => screen.getAllByRole("rowheader").map((header) => header.textContent)

const tabbed = () => days().find((day) => day.tabIndex === 0) ?? document.body

describe("a calendar's week", () => {
  it("starts on the day it is told, and names the days in its locale", () => {
    expect([gridOf("2026-11", 1)[0], indexIn("2026-11-01", 1)]).toEqual(["2026-10-26", 6])
    expect(gridOf("2026-12", 1)[0]).toBe("2026-11-30")
    expect(["Home", "End"].map((key) => Option.getOrNull(movedBy(key, "2026-11-01", 1)))).toEqual([
      "2026-10-26",
      "2026-11-01",
    ])
    expect(weekdaysOf({ firstDay: 1, locale: "en-GB" }).map(({ short }) => short)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ])
    expect(weekdaysOf({ firstDay: 6, locale: "en-US" })[0]).toEqual({
      name: "Saturday",
      short: "Sat",
    })
  })

  it.live("lays out, titles and moves by the week it is given", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Weeks)
      yield* Testing.find("grid", "novembre 2026")
      expect(screen.getByLabelText("Weekdays").textContent).toBe(
        "lun. mar. mer. jeu. ven. sam. dim.",
      )
      expect(days()[0]?.getAttribute("aria-label")).toBe("lundi 26 octobre 2026")
      expect(tabbed().getAttribute("aria-label")).toBe("dimanche 1 novembre 2026")

      fireEvent.keyDown(tabbed(), { key: "Home" })
      yield* Testing.eventually(() =>
        expect(tabbed().getAttribute("aria-label")).toBe("lundi 26 octobre 2026"),
      )
      expect(numbers()).toEqual(["40", "41", "42", "43", "44", "45"])

      fireEvent.keyDown(tabbed(), { key: "PageDown" })
      yield* Testing.eventually(() =>
        expect(numbers()).toEqual(["44", "45", "46", "47", "48", "49"]),
      )
    }),
  )

  it("numbers weeks by ISO 8601, the week holding its Thursday", () => {
    expect(
      ["2026-01-01", "2027-01-01", "2024-12-30", "2026-11-26", "2027-01-04"].map(isoWeekOf),
    ).toEqual([1, 53, 1, 48, 1])
    expect([rowWeek("2026-11-01", 0), rowWeek("2026-10-26", 1), rowWeek("2026-10-31", 6)]).toEqual([
      45, 44, 45,
    ])
  })
})
