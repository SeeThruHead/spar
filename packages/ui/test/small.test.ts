import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import * as Testing from "spar/testing"
import { initialsOf } from "../src/headless/Avatar.ts"
import { stepsOf } from "../src/headless/Pagination.ts"
import { percentOf } from "../src/headless/Progress.ts"
import { pressedAfter } from "../src/headless/Choice.ts"
import { Loading, Pages, People, Toggles, Trail } from "./SmallKit.tsx"

const pressed = () =>
  screen
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-pressed") === "true")
    .map((button) => button.textContent)

const key = (name: string) =>
  Effect.sync(() => {
    const active = document.activeElement

    return active === null || fireEvent.keyDown(active, { key: name })
  })

const stops = () =>
  ["Small", "Medium", "Large"].map((name) =>
    screen.getByRole("button", { name }).getAttribute("tabindex"),
  )

const at = (page: string) =>
  Testing.eventually(() => {
    expect(screen.getByLabelText("At").textContent).toBe(page)
    expect(document.querySelector('[aria-current="page"]')?.textContent).toBe(page)
  })

const focused = (name: string) =>
  Testing.eventually(() => expect(document.activeElement?.textContent).toBe(name))

describe("toggles", () => {
  it.live("a toggle says whether it is pressed, and turns over", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Toggles)
      expect(pressed()).toEqual(["Bar"])
      yield* Testing.click("button", "Bold")
      yield* Testing.eventually(() => expect(pressed()).toEqual(["Bold", "Bar"]))
      yield* Testing.click("button", "Bold")
      yield* Testing.eventually(() => expect(pressed()).toEqual(["Bar"]))
    }),
  )

  it.live("a group of one holds one or none, and a group of several any", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Toggles)
      yield* Testing.click("button", "Small")
      yield* Testing.click("button", "Large")
      yield* Testing.click("button", "Accent")
      yield* Testing.eventually(() => expect(pressed()).toEqual(["Large", "Accent", "Bar"]))
      yield* Testing.click("button", "Large")
      yield* Testing.click("button", "Bar")
      yield* Testing.eventually(() => expect(pressed()).toEqual(["Accent"]))
    }),
  )

  it.live("a group is one stop for Tab, and the arrows move inside it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Toggles)

      const small = yield* Testing.find("button", "Small")
      expect(stops()).toEqual(["0", "-1", "-1"])
      yield* Effect.sync(() => small.focus())
      expect(yield* key("ArrowRight")).toBe(false)
      yield* focused("Medium")
      yield* Testing.eventually(() => expect(stops()).toEqual(["-1", "0", "-1"]))
      yield* key("End")
      yield* focused("Large")
      yield* key("ArrowRight")
      yield* focused("Small")
      expect(yield* key("x")).toBe(true)
      yield* focused("Small")
      expect(pressed()).toEqual(["Bar"])
    }),
  )

  it.prop(
    "pressing twice changes nothing, and a group of one never holds two",
    [Schema.Array(Schema.Literals(["a", "b", "c"])), Schema.Literals(["a", "b", "c"])],
    ([presses, last]) => {
      const one = presses.reduce<ReadonlyArray<string>>(
        (held, value) => pressedAfter(held, value, false),
        [],
      )
      const several = presses.reduce<ReadonlyArray<string>>(
        (held, value) => pressedAfter(held, value, true),
        [],
      )
      const twice = pressedAfter(pressedAfter(several, last, true), last, true)

      expect(one.length).toBeLessThanOrEqual(1)
      expect(twice.toSorted()).toEqual(several.toSorted())
      expect(new Set(several).size).toBe(several.length)
    },
  )
})

describe("progress", () => {
  it.live("says how far it is, kept between nothing and all of it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Loading)

      const bar = yield* Testing.find("progressbar", "Upload")
      const seen = () => [
        bar.getAttribute("aria-valuenow"),
        bar.getAttribute("data-state"),
        bar.querySelector<HTMLElement>(".spar-progress-bar")?.style.inlineSize ?? "",
      ]

      expect([bar.getAttribute("aria-valuemin"), bar.getAttribute("aria-valuemax")]).toEqual([
        "0",
        "20",
      ])
      expect(seen()).toEqual([null, "waiting", ""])
      yield* Testing.click("button", "Start")
      yield* Testing.eventually(() => expect(seen()).toEqual(["5", "known", "25%"]))
      yield* Testing.click("button", "Past")
      yield* Testing.eventually(() => expect(seen()).toEqual(["20", "known", "100%"]))
      yield* Testing.click("button", "Before")
      yield* Testing.eventually(() => expect(seen()).toEqual(["0", "known", "0%"]))
    }),
  )

  it("is nothing of nothing", () => {
    expect([percentOf(1, 0), percentOf(1, -1), percentOf(1, 4)]).toEqual([0, 0, 25])
  })
})

describe("an avatar", () => {
  it("has the first letters of the first and last words", () => {
    expect(["Ada King Lovelace", "grace", "  ", "ƒoo bar", "Jo Jo"].map(initialsOf)).toEqual([
      "AL",
      "G",
      "",
      "ƑB",
      "JJ",
    ])
  })

  it.live("shows its picture, and its initials when it has none or it does not load", () =>
    Effect.gen(function* () {
      yield* Testing.mount(People)

      const ada = yield* Testing.find("img", "Ada King Lovelace")
      const grace = yield* Testing.find("img", "Grace")
      const picture = grace.querySelector("img")

      expect(ada.textContent).toBe("AL")
      expect(grace.textContent).toBe("")
      expect(picture?.getAttribute("src")).toBe("/grace.png")
      expect(picture?.getAttribute("alt")).toBe("")
      yield* Effect.sync(() => picture?.dispatchEvent(new Event("error")))
      yield* Testing.eventually(() => expect(grace.textContent).toBe("G"))
      expect(grace.querySelector("img")).toBeNull()
    }),
  )
})

describe("a breadcrumb", () => {
  it.live("links to each step but the one it is on", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trail)

      const trail = yield* Testing.find("navigation", "Where you are")
      const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"))

      expect(links).toEqual(["/home", "/projects"])
      expect(trail.querySelector('[aria-current="page"]')?.textContent).toBe("Spar")
      yield* Testing.click("link", "Projects")
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Went").textContent).toBe("Projects"),
      )
    }),
  )
})

const shown = (page: number, pages: number): string =>
  stepsOf(page, pages)
    .map((step) => (step.isGap ? "…" : step.page))
    .join(" ")

describe("pagination", () => {
  it("shows the ends and the pages beside this one, with a gap only over two or more", () => {
    expect(shown(1, 1)).toBe("1")
    expect(shown(1, 0)).toBe("")
    expect(shown(1, 9)).toBe("1 2 … 9")
    expect(shown(3, 9)).toBe("1 2 3 4 … 9")
    expect(shown(4, 9)).toBe("1 2 3 4 5 … 9")
    expect(shown(5, 9)).toBe("1 … 4 5 6 … 9")
    expect(shown(9, 9)).toBe("1 … 8 9")
    expect(shown(2, 4)).toBe("1 2 3 4")
  })

  it.prop(
    "goes up without repeating, holds the ends and this page, and its gaps hide two or more",
    [
      Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 40 })),
      Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 40 })),
    ],
    ([one, other]) => {
      const page = Math.min(one, other)
      const pages = Math.max(one, other)
      const steps = stepsOf(page, pages)
      const numbers = steps.flatMap((step) => (step.isGap ? [] : [step.page]))
      const jumps = numbers.slice(1).map((next, index) => next - (numbers[index] ?? next))

      expect(numbers).toEqual([...new Set(numbers)].toSorted((left, right) => left - right))
      expect([numbers.at(0), numbers.at(-1), numbers.includes(page)]).toEqual([1, pages, true])
      expect(jumps.filter((jump) => jump > 1).length).toBe(steps.length - numbers.length)
      expect(jumps).not.toContain(2)
      expect(new Set(steps.map((step) => step.key)).size).toBe(steps.length)
    },
  )

  it.live("goes to a page, the next and the one before, and stops at the ends", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Pages)

      const previous = yield* Testing.find("button", "Previous")
      const next = yield* Testing.find("button", "Next")

      yield* at("1")
      expect(previous).toHaveProperty("disabled", true)
      yield* Testing.click("button", "Next")
      yield* at("2")
      yield* Testing.click("button", "Page 9")
      yield* at("9")
      expect(next).toHaveProperty("disabled", true)
      yield* Testing.click("button", "Previous")
      yield* at("8")
      expect([previous, next].map((button) => Reflect.get(button, "disabled"))).toEqual([
        false,
        false,
      ])
    }),
  )
})
