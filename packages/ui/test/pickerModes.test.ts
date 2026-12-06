import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { monthsText } from "../src/headless/MonthPickerInput.ts"
import { RangeInputs, Ranges, SeveralDays } from "./PickerModesKit.tsx"

const shown = (label: string) => screen.getByLabelText(label).textContent

const selected = (name: string) =>
  screen.getByRole("button", { name }).closest("[role=gridcell]")?.getAttribute("aria-selected")

const press = (name: string) => Testing.click("button", name)

const hover = (name: string) =>
  Effect.sync(() => fireEvent.pointerEnter(screen.getByRole("button", { name })))

describe("a calendar of several days", () => {
  it.live("toggles each day pressed in or out, keeps them in order, and marks every one", () =>
    Effect.gen(function* () {
      yield* Testing.mount(SeveralDays)
      yield* Testing.find("group", "Days off")

      expect(screen.getByRole("grid").getAttribute("aria-multiselectable")).toBe("true")
      expect(shown("owned month")).toBe("January 2027")
      yield* press("Thursday, November 12, 2026")
      yield* press("Tuesday, November 3, 2026")
      yield* Testing.eventually(() => expect(shown("picked")).toBe("2026-11-03 2026-11-12"))
      expect([
        selected("Tuesday, November 3, 2026"),
        selected("Wednesday, November 4, 2026"),
      ]).toEqual(["true", "false"])
      yield* press("Thursday, November 12, 2026")
      yield* Testing.eventually(() => expect(shown("picked")).toBe("2026-11-03"))
      yield* press("Saturday, November 28, 2026")
      yield* Effect.sleep("20 millis")
      expect(shown("picked")).toBe("2026-11-03")
    }),
  )
})

describe("a range of months or years", () => {
  it.live(
    "takes a first and a last in either order, shows the span while picking, and reports once",
    () =>
      Effect.gen(function* () {
        yield* Testing.mount(Ranges)
        yield* Testing.find("group", "Months")

        expect(
          screen.getAllByRole("grid").map((grid) => grid.getAttribute("aria-multiselectable")),
        ).toEqual(["true", "true"])
        expect(selected("2033")).toBe("true")
        expect(selected("2035")).toBe("false")
        yield* press("May 2026")
        yield* hover("February 2026")
        yield* Testing.eventually(() => expect(selected("March 2026")).toBe("true"))
        expect(shown("Picked months")).toBe("..")
        yield* hover("December 2026")
        expect(selected("March 2026")).toBe("true")
        yield* press("February 2026")
        yield* Testing.eventually(() => expect(shown("Picked months")).toBe("2026-02..2026-05"))
        expect([selected("April 2026"), selected("June 2026")]).toEqual(["true", "false"])

        yield* press("2031")
        yield* Effect.sleep("20 millis")
        expect(shown("Picked years")).toBe("2032..2034")
        yield* press("2036")
        yield* Testing.eventually(() => expect(shown("Picked years")).toBe("2031..2036"))
      }),
  )
})

describe("a range input of months or years", () => {
  it.live("says its span as text and hands both ends to the form", () =>
    Effect.gen(function* () {
      yield* Testing.mount(RangeInputs)

      expect(screen.getByRole("button", { name: /Season/ }).textContent).toBe("Pick months")
      yield* press("Pick months")
      yield* press("Pick years")
      yield* Testing.eventually(() =>
        expect(screen.getByRole("button", { name: /Season/ }).textContent).toBe(
          "March 2026 – May 2026",
        ),
      )
      expect(screen.getByRole("button", { name: /Era/ }).textContent).toBe("2030 – 2033")
      expect(
        [...document.querySelectorAll("input")].map((input) => `${input.name}=${input.value}`),
      ).toEqual(["season-start=2026-03", "season-end=2026-05", "era-start=2030", "era-end=2033"])
      expect(monthsText({ start: "2026-03", end: "2026-05" })).toBe("March 2026 – May 2026")
    }),
  )
})
