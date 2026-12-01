import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import { View } from "spar"
import * as Testing from "spar/testing"
import { dayTitle, daysBetween, gridOf, weekdays } from "../src/days.ts"
import { Dates } from "../src/headless/Dates.ts"
import { CalendarGaps } from "./CalendarGapsKit.tsx"
import { PageView } from "./HeadlessKit.tsx"

type Which = "calendar" | "range" | "picker" | "range picker"

const app = (which: Which, start: string, dates: Dates) =>
  Testing.mount(
    Effect.fn("Page")(function* () {
      return { content: yield* View.mount(CalendarGaps, { which, start, dates }) }
    }, Effect.map(PageView)),
  )

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const key = (name: string) =>
  Effect.suspend(() =>
    Effect.sync(() => fireEvent.keyDown(document.activeElement ?? document.body, { key: name })),
  )

const button = (name: string) => screen.getByRole("button", { name })

const press = (name: string) => Effect.sync(() => fireEvent.click(button(name)))

const pass = (name: string) => Effect.sync(() => fireEvent.pointerEnter(button(name)))

const focusIs = (name: string) =>
  Testing.eventually(() => expect(document.activeElement?.getAttribute("aria-label")).toBe(name))

const isOff = (name: string) => button(name).getAttribute("aria-disabled")

const heads = () => screen.getAllByRole("columnheader").map((each) => each.textContent)

const selected = () =>
  screen.getAllByRole("gridcell").filter((cell) => cell.getAttribute("aria-selected") === "true")
    .length

const within: Dates = { min: "2026-11-10", max: "2026-12-20" }

const noWeekends: Dates = {
  isUnavailable: (day) => dayTitle(day).startsWith("S"),
}

const german: Dates = {
  locale: "de",
  weekStart: 1,
  words: {
    previous: "Voriger Monat",
    next: "Nächster Monat",
    pick: "Datum wählen",
    pickRange: "Zeitraum wählen",
    to: "bis",
  },
}

describe("days of a calendar", () => {
  it("lay a month out from the day its weeks start on", () => {
    expect(gridOf("2026-11", 1)[0]).toBe("2026-10-26")
    expect(gridOf("2026-11", 6)[0]).toBe("2026-10-31")
    expect(gridOf("2026-11", 1)).toHaveLength(42)
    expect(weekdays("en-US", 1).map(({ short }) => short)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ])
  })

  it("are counted from one to another, both in", () => {
    expect(daysBetween("2026-11-29", "2026-12-01")).toEqual([
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
    ])
    expect(daysBetween("2026-12-02", "2026-12-01")).toEqual([])
  })

  it("are described by a Schema", () => {
    expect(
      [{}, german, noWeekends, { weekStart: 7 }, { isUnavailable: "weekends" }].map((each) =>
        Schema.is(Dates)(each),
      ),
    ).toEqual([true, true, true, false, false])
  })
})

describe("a calendar", () => {
  it.live("speaks its locale, and starts its weeks where it is told to", () =>
    Effect.gen(function* () {
      yield* app("calendar", "2026-11-26", german)
      yield* Testing.find("grid", "November 2026")
      expect(heads()).toEqual(["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"])
      expect(screen.getAllByRole("columnheader")[0]?.getAttribute("abbr")).toBe("Montag")
      yield* Effect.sync(() => button("Donnerstag, 26. November 2026").focus())
      yield* key("Home")
      yield* focusIs("Montag, 23. November 2026")
      yield* key("End")
      yield* focusIs("Sonntag, 29. November 2026")
      yield* press("Nächster Monat")
      yield* Testing.find("grid", "Dezember 2026")
      yield* press("Voriger Monat")
      yield* Testing.find("grid", "November 2026")
    }),
  )

  it.live("writes its numbers as its locale does", () =>
    Effect.gen(function* () {
      yield* app("calendar", "2026-11-26", { locale: "ar-EG" })
      yield* Testing.find("grid")
      expect(screen.getAllByRole("gridcell")[0]?.textContent).toBe("١")
    }),
  )

  it.live("keeps the focus and the months between its least and greatest day", () =>
    Effect.gen(function* () {
      yield* app("calendar", "2026-11-12", within)
      expect(isOff("Monday, November 9, 2026")).toBe("true")
      expect(isOff("Tuesday, November 10, 2026")).toBeNull()
      expect(isOff("Previous month")).toBe("true")
      expect(isOff("Next month")).toBeNull()
      yield* press("Previous month")
      yield* press("Monday, November 9, 2026")
      yield* Effect.sleep("20 millis")
      yield* Testing.find("grid", "November 2026")
      yield* says("day", "2026-11-12")
      expect(button("Thursday, November 12, 2026").getAttribute("tabindex")).toBe("0")
      yield* Effect.sync(() => button("Thursday, November 12, 2026").focus())
      yield* key("ArrowUp")
      yield* focusIs("Tuesday, November 10, 2026")
      yield* key("PageUp")
      yield* focusIs("Tuesday, November 10, 2026")
      yield* key("PageDown")
      yield* focusIs("Thursday, December 10, 2026")
      yield* key("PageDown")
      yield* focusIs("Sunday, December 20, 2026")
      expect(isOff("Next month")).toBe("true")
      expect(isOff("Previous month")).toBeNull()
      yield* press("Next month")
      yield* Effect.sleep("20 millis")
      yield* Testing.find("grid", "December 2026")
      yield* press("Previous month")
      yield* Testing.find("grid", "November 2026")
      yield* press("Next month")
      yield* Testing.find("grid", "December 2026")
      yield* press("Sunday, December 20, 2026")
      yield* says("day", "2026-12-20")
    }),
  )

  it.live("goes to its edge when a month away is past it, and opens inside", () =>
    Effect.gen(function* () {
      yield* app("calendar", "2026-12-25", { min: "2026-11-28", max: "2026-12-20" })
      yield* Testing.eventually(() =>
        expect(button("Sunday, December 20, 2026").getAttribute("tabindex")).toBe("0"),
      )
      yield* press("Previous month")
      yield* Testing.eventually(() =>
        expect(button("Saturday, November 28, 2026").getAttribute("tabindex")).toBe("0"),
      )
    }),
  )

  it.live("steps over days that cannot be had, and does not give them", () =>
    Effect.gen(function* () {
      yield* app("calendar", "2026-11-27", noWeekends)
      yield* Effect.sync(() => button("Friday, November 27, 2026").focus())
      yield* key("ArrowRight")
      yield* focusIs("Saturday, November 28, 2026")
      expect(isOff("Saturday, November 28, 2026")).toBe("true")
      yield* press("Saturday, November 28, 2026")
      yield* Effect.sleep("20 millis")
      yield* says("day", "2026-11-27")
      yield* press("Monday, November 30, 2026")
      yield* says("day", "2026-11-30")
    }),
  )
})

describe("a calendar of a range", () => {
  it.live("does not reach over days that cannot be had, but starts again past them", () =>
    Effect.gen(function* () {
      yield* app("range", "2026-11-02", noWeekends)
      yield* press("Thursday, November 12, 2026")
      yield* Testing.eventually(() => expect(selected()).toBe(1))
      yield* pass("Friday, November 13, 2026")
      yield* Testing.eventually(() => expect(selected()).toBe(2))
      yield* pass("Monday, November 16, 2026")
      yield* Effect.sleep("20 millis")
      expect(selected()).toBe(2)
      yield* press("Monday, November 16, 2026")
      yield* Testing.eventually(() => expect(selected()).toBe(1))
      yield* says("range", "2026-11-02 2026-11-02")
      yield* press("Wednesday, November 18, 2026")
      yield* says("range", "2026-11-16 2026-11-18")
    }),
  )
})

describe("pickers of dates", () => {
  it.live("speak their locale, and keep their calendar to its days", () =>
    Effect.gen(function* () {
      yield* app("picker", "", { ...german, min: "2100-01-05" })
      yield* Testing.click("button", "Due: Datum wählen")
      yield* Testing.find("dialog", "Due")
      yield* Testing.eventually(() => expect(heads()[0]).toBe("Mo"))
      expect(isOff("Voriger Monat")).toBe("true")
      yield* focusIs("Dienstag, 5. Januar 2100")
    }),
  )

  it.live("say a range in their locale and words", () =>
    Effect.gen(function* () {
      yield* app("range picker", "2026-11-10", german)
      yield* Testing.click(
        "button",
        "Away: Dienstag, 10. November 2026 bis Dienstag, 10. November 2026",
      )
      yield* Testing.find("dialog", "Away")
      yield* Testing.eventually(() => expect(heads()[0]).toBe("Mo"))
    }),
  )

  it.live("ask for a range in their words when there is none", () =>
    Effect.gen(function* () {
      yield* app("range picker", "", german)
      yield* Testing.find("button", "Away: Zeitraum wählen")
    }),
  )
})
