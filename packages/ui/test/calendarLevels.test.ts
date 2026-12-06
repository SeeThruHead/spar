import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { DateTime, Effect } from "effect"
import * as Testing from "spar/testing"
import { isoDay } from "../src/days.ts"
import { Levels } from "./LevelKit.tsx"

const shown = (label: string) => screen.getByLabelText(label).textContent

const climb = () => screen.getAllByRole("button")[0] ?? document.body

const climbed = Effect.sync(() => fireEvent.click(climb()))

describe("a calendar's levels", () => {
  it.live("climbs from month to year to decade, and comes down on a pick", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Levels())
      yield* Testing.eventually(() => expect(climb().textContent).toBe("November 2026"))
      expect(shown("First date")).toBe("2026-11-01")

      yield* climbed
      yield* Testing.eventually(() =>
        expect([shown("Level"), climb().textContent]).toEqual(["year", "2026"]),
      )
      yield* climbed
      yield* Testing.eventually(() =>
        expect([shown("Level"), climb().textContent]).toEqual(["decade", "2020 – 2029"]),
      )
      expect(climb()).toHaveProperty("disabled", true)

      yield* Testing.click("button", "Next decade")
      yield* Testing.eventually(() => expect(shown("Page")).toBe("2030-11"))
      yield* Testing.click("button", "2033")
      yield* Testing.eventually(() =>
        expect([shown("Level"), shown("Page")]).toEqual(["year", "2033-11"]),
      )
      yield* Testing.click("button", "Previous year")
      yield* Testing.eventually(() => expect(shown("Page")).toBe("2032-11"))
      yield* Testing.click("button", "March 2032")
      yield* Testing.eventually(() =>
        expect([shown("Level"), shown("Page"), climb().textContent]).toEqual([
          "month",
          "2032-03",
          "March 2032",
        ]),
      )
      expect(shown("First date")).toBe("2032-02-29")
    }),
  )

  it.live("starts at a level and keeps between the lowest and highest it is given", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Levels({ level: "decade", minLevel: "year" }))
      yield* Testing.eventually(() => expect(shown("Level")).toBe("decade"))
      yield* Testing.click("button", "2028")
      yield* Testing.eventually(() =>
        expect([shown("Level"), shown("Page"), shown("Picked")]).toEqual(["year", "2028-11", ""]),
      )
      expect(selectedCells()).toEqual([])
      yield* Testing.click("button", "May 2028")
      yield* Testing.eventually(() =>
        expect([shown("Level"), shown("Page"), shown("Picked")]).toEqual([
          "year",
          "2028-05",
          "2028-05-01",
        ]),
      )
      expect(selectedCells()).toEqual(["May", "2028"])
      yield* climbed
      yield* Testing.eventually(() => expect(shown("Level")).toBe("decade"))
    }),
  )

  it.live("goes no higher than its top level, and a static month can't be pressed", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Levels({ level: "decade", maxLevel: "month", static: true }))
      yield* Testing.eventually(() => expect(shown("Level")).toBe("month"))
      expect(climb()).toHaveProperty("disabled", true)
      expect(firstDay().tabIndex).toBe(-1)
      yield* Effect.sync(() => fireEvent.keyDown(firstDay(), { key: "ArrowRight" }))
      yield* Effect.sync(() => fireEvent.click(firstDay()))
      yield* Effect.sleep("20 millis")
      expect(shown("Page")).toBe("2026-11")
    }),
  )

  it.live("a pick at the lowest level of years asks for the year's first day", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Levels({ level: "decade", minLevel: "decade" }))
      yield* Testing.click("button", "2028")
      yield* Testing.eventually(() =>
        expect([shown("Level"), shown("Picked")]).toEqual(["decade", "2028-01-01"]),
      )
      expect(selectedCells()).toEqual(["Jan", "2028"])
    }),
  )

  it.live("marks today's day", () =>
    Effect.gen(function* () {
      const now = yield* DateTime.now
      const today = isoDay(now)

      yield* Testing.mount(Levels({ onToday: true }))
      yield* Testing.eventually(() =>
        expect(
          Array.from(document.querySelectorAll("[data-today]"), (mark) => mark.textContent),
        ).toEqual([today]),
      )
    }),
  )

  it.live("climbs only as high as told", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Levels({ maxLevel: "year" }))
      yield* Testing.eventually(() => expect(shown("Level")).toBe("month"))
      yield* climbed
      yield* Testing.eventually(() => expect(shown("Level")).toBe("year"))
      expect(climb()).toHaveProperty("disabled", true)
    }),
  )
})

const selectedCells = () =>
  screen.queryAllByRole("gridcell", { selected: true }).map((cell) => cell.textContent)

const firstDay = () => screen.getByRole("button", { name: /November 1, 2026|February 29, 2032/ })
