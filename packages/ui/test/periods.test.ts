import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { DateTime, Effect, Option, Schema } from "effect"
import * as Testing from "spar/testing"
import { decadeTitle, isWithinBounds, monthsIn, movedIn, yearsIn } from "../src/periods.ts"
import { Pickers, Plain } from "./PickerKit.tsx"

const key = (pressed: string) =>
  Effect.sync(() => fireEvent.keyDown(document.activeElement ?? document.body, { key: pressed }))

const focused = () => document.activeElement?.getAttribute("aria-label")

const shown = (label: string) => screen.getByLabelText(label).textContent

const Count = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 12 }))

describe("periods", () => {
  it("names a year's months and a decade's years", () => {
    expect(
      monthsIn("2026")
        .map(({ text }) => text)
        .join(" "),
    ).toBe("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec")
    expect(monthsIn("2026")[10]).toEqual({
      value: "2026-11",
      text: "Nov",
      title: "November 2026",
    })
    expect(yearsIn("2034").map(({ value }) => value)).toEqual(
      Array.from({ length: 10 }, (_, index) => String(2030 + index)),
    )
    expect(decadeTitle("2034")).toBe("2030 – 2039")
    expect(isWithinBounds("2026-01", { earliest: "2026-02-10" })).toBe(false)
    expect(isWithinBounds("2026", { earliest: "2026-02-10", latest: "2026-03-01" })).toBe(true)
    expect(isWithinBounds("2027", { latest: "2026-03-01" })).toBe(false)
  })

  it.prop(
    "moves stay inside the grid",
    [Count, Count, Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 4 }))],
    ([count, at, columns]) => {
      const index = (at - 1) % count

      ;["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "x"].forEach(
        (pressed) => {
          Option.match(movedIn(pressed, index, count, columns), {
            onNone: () => undefined,
            onSome: (next) => expect(next >= 0 && next < count).toBe(true),
          })
        },
      )
      expect(movedIn("End", index, count, columns)).toEqual(Option.some(count - 1))
    },
  )
})

describe("month and year pickers", () => {
  it.live(
    "rove by row and column, skip nothing, refuse months outside the bounds, and turn pages",
    () =>
      Effect.gen(function* () {
        yield* Testing.mount(Pickers)
        yield* Testing.eventually(() => expect(focused()).toBe("November 2026"))

        const grid = yield* Testing.find("grid", "2026")

        expect(grid.querySelectorAll("tbody tr").length).toBe(4)
        expect(
          screen
            .getByRole("button", { name: "November 2026" })
            .parentElement?.getAttribute("aria-selected"),
        ).toBe("true")

        yield* key("ArrowUp")
        yield* Testing.eventually(() => expect(focused()).toBe("August 2026"))
        yield* key("ArrowRight")
        yield* key("Home")
        yield* Testing.eventually(() => expect(focused()).toBe("January 2026"))
        yield* key("ArrowLeft")
        yield* key("x")
        expect(
          screen.getByRole("button", { name: "January 2026" }).getAttribute("aria-disabled"),
        ).toBe("true")
        yield* Testing.click("button", "January 2026")
        yield* Testing.click("button", "March 2026")
        yield* Testing.eventually(() => expect(shown("Picked month")).toBe("2026-03"))
        expect(screen.getByRole("button", { name: "Previous year" })).toHaveProperty(
          "disabled",
          true,
        )

        yield* Testing.click("button", "Next year")
        yield* Testing.find("grid", "2027")
        expect(screen.getByRole("button", { name: "Next year" })).toHaveProperty("disabled", true)

        yield* Testing.find("grid", "2030 – 2039")
        yield* Testing.click("button", "2034")
        yield* Testing.eventually(() => expect(shown("Picked year")).toBe("2034"))
        yield* Testing.click("button", "Previous decade")
        yield* Testing.find("grid", "2020 – 2029")
        expect(screen.getAllByRole("row").length).toBe(8)
      }),
  )

  it.live("start on this year and its decade when nothing is picked", () =>
    Effect.gen(function* () {
      const now = yield* DateTime.now
      const year = DateTime.getPartUtc(now, "year")
      const first = Math.floor(year / 10) * 10

      yield* Testing.mount(Plain)
      yield* Testing.find("grid", String(year))
      yield* Testing.find("grid", `${first} – ${first + 9}`)
      yield* Testing.find("grid", "1980 – 1989")
    }),
  )
})
