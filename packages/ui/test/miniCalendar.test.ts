import { describe, expect, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { DateTime, Effect } from "effect"
import * as Testing from "spar/testing"
import { Strip } from "./MiniCalendarKit.tsx"

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const days = () =>
  screen
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label"))
    .filter((name) => name !== null && /^\d{4}-/.test(name))

const controls = () =>
  screen.getAllByRole("button").filter((button) => /[‹›]/.test(button.textContent ?? ""))

describe("a mini calendar", () => {
  it.live(
    "shows seven days from the picked day, each named by its date with its month and number",
    () =>
      Effect.gen(function* () {
        yield* Testing.mount(Strip({ initial: "2026-02-26" }))

        const first = yield* Testing.find("button", "2026-02-26")

        expect(days()).toEqual([
          "2026-02-26",
          "2026-02-27",
          "2026-02-28",
          "2026-03-01",
          "2026-03-02",
          "2026-03-03",
          "2026-03-04",
        ])
        expect(first.textContent).toBe("Feb 26")
        expect(screen.getByRole("button", { name: "2026-03-01" }).textContent).toBe("Mar 1")
        expect(first.getAttribute("aria-pressed")).toBe("true")
        expect(
          screen.getByRole("button", { name: "2026-02-27" }).getAttribute("aria-pressed"),
        ).toBe("false")
      }),
  )

  it.live("asks a pressed day, and turns by its count both ways", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Strip({ initialPage: "2026-02-01", count: 3 }))

      yield* Testing.click("button", "2026-02-02")
      yield* says("Picked", "2026-02-02")
      expect(screen.getByRole("button", { name: "2026-02-02" }).getAttribute("aria-pressed")).toBe(
        "true",
      )
      yield* Effect.sync(() => controls()[1]?.click())
      yield* says("Page", "2026-02-04")
      expect(days()).toEqual(["2026-02-04", "2026-02-05", "2026-02-06"])
      yield* Effect.sync(() => controls()[0]?.click())
      yield* Effect.sync(() => controls()[0]?.click())
      yield* says("Page", "2026-01-29")
    }),
  )

  it.live("disables days outside its bounds, and the turns past them", () =>
    Effect.gen(function* () {
      yield* Testing.mount(
        Strip({
          initialPage: "2026-02-01",
          count: 3,
          bounds: { earliest: "2026-02-02", latest: "2026-02-03" },
        }),
      )

      yield* Testing.find("button", "2026-02-01")
      expect(screen.getByRole("button", { name: "2026-02-01" })).toHaveProperty("disabled", true)
      expect(screen.getByRole("button", { name: "2026-02-02" })).toHaveProperty("disabled", false)
      expect(screen.getByRole("button", { name: "2026-02-03" })).toHaveProperty("disabled", false)
      expect(controls().map((button) => button.hasAttribute("disabled"))).toEqual([true, true])
    }),
  )

  it.live(
    "enables its turns while the days beyond are within bounds, and names them when told",
    () =>
      Effect.gen(function* () {
        yield* Testing.mount(
          Strip({
            initialPage: "2026-02-10",
            count: 3,
            bounds: { earliest: "2026-02-09", latest: "2026-02-13" },
            named: true,
            locale: "de-DE",
          }),
        )

        const earlier = yield* Testing.find("button", "Earlier")

        expect(earlier.hasAttribute("disabled")).toBe(false)
        expect(screen.getByRole("button", { name: "Later" }).hasAttribute("disabled")).toBe(false)
        expect(screen.getByRole("button", { name: "2026-02-10" }).textContent).toBe(
          `${DateTime.formatUtc(DateTime.makeUnsafe("2026-02-10T00:00:00Z"), { locale: "de-DE", month: "short" })} 10`,
        )
      }),
  )

  it.live("starts at today when nothing is picked, and its turns carry no name of their own", () =>
    Effect.gen(function* () {
      const today = DateTime.formatIsoDateUtc(yield* DateTime.now)

      yield* Testing.mount(Strip({}))
      yield* says("Page", today)
      expect(controls().map((button) => button.getAttribute("aria-label"))).toEqual([null, null])
    }),
  )
})
