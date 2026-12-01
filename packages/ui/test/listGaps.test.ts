import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import { View } from "spar"
import * as Testing from "spar/testing"
import { Filter, containing, folded, groupsOf } from "../src/headless/Choice.ts"
import { PageView } from "./HeadlessKit.tsx"
import { ListGaps, foods } from "./ListGapsKit.tsx"

type Given = {
  readonly start?: string
  readonly starts?: ReadonlyArray<string>
  readonly answers?: "now" | "late" | "never"
}

const app = (which: string, { start = "", starts = [], answers = "now" }: Given = {}) =>
  Testing.mount(
    Effect.fn("Page")(function* () {
      return { content: yield* View.mount(ListGaps, { which, start, starts, answers }) }
    }, Effect.map(PageView)),
  )

const key = (node: Element, name: string, more: Readonly<Record<string, unknown>> = {}) =>
  Effect.sync(() => fireEvent.keyDown(node, { key: name, ...more }))

const focusedKey = (name: string) =>
  Effect.suspend(() => key(document.activeElement ?? document.body, name))

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const shows = (text: string) =>
  Testing.eventually(() =>
    expect(screen.getByRole("combobox", { name: "Food" })).toHaveProperty("value", text),
  )

const labels = () => screen.queryAllByRole("option").map((option) => option.textContent)

const offers = (...expected: ReadonlyArray<string>) =>
  Testing.eventually(() => expect(labels()).toEqual(expected))

const focusIs = (text: string) =>
  Testing.eventually(() => expect(document.activeElement?.textContent).toBe(text))

const posted = () =>
  [...document.querySelectorAll('input[type="hidden"][name="food"]')].map((input) =>
    input.getAttribute("value"),
  )

const like = (label: string, typed: string, locale: string) =>
  containing(locale)({ value: "x", label }, typed)

const status = () => document.querySelector(".spar-combobox-status")?.textContent

describe("choices", () => {
  it("are grouped in the order their groups come, with those in none together", () => {
    expect(groupsOf(foods).map(({ label, choices }) => [label, choices.length])).toEqual([
      ["Fruit", 3],
      ["Roots", 1],
      ["", 1],
    ])
  })

  it("are found by what is in them, without accents, as a locale has its letters", () => {
    expect(like("Açaí", " ACAI ", "en")).toBe(true)
    expect(like("Acai", "açaí", "en")).toBe(true)
    expect(like("Açaí", "acay", "en")).toBe(false)
    expect(folded("I", "tr")).toBe("ı")
    expect(folded("I", "en")).toBe("i")
    expect(like("Isparta", "is", "en")).toBe(true)
    expect(like("Isparta", "is", "tr")).toBe(false)
  })

  it("take a filter of an app's own", () => {
    expect([() => true, "x", null].map((each) => Schema.is(Filter)(each))).toEqual([
      true,
      false,
      false,
    ])
  })
})

describe("a listbox", () => {
  it.live("has groups, what is off in them, and a placeholder", () =>
    Effect.gen(function* () {
      yield* app("listbox")

      const food = yield* Testing.find("combobox", "Food")

      expect(food.textContent).toBe("Pick one")
      expect(food.hasAttribute("data-placeholder")).toBe(true)
      yield* Testing.click("combobox", "Food")

      const apricot = yield* Testing.find("option", "Apricot")

      expect(apricot.closest('[role="group"]')?.getAttribute("aria-label")).toBe("Fruit")
      expect(screen.getAllByRole("group").length).toBe(2)
      expect(apricot.getAttribute("aria-disabled")).toBe("true")
      yield* Effect.sync(() => fireEvent.click(apricot))
      yield* Effect.sleep("20 millis")
      yield* says("one", "")
      yield* Testing.click("option", "Bread")
      yield* says("one", "bread")
      expect(food.textContent).toBe("Bread")
      expect(food.hasAttribute("data-placeholder")).toBe(false)
    }),
  )

  it.live("is stepped through as it is shown, its groups together", () =>
    Effect.gen(function* () {
      yield* app("mixed listbox")
      yield* Testing.click("combobox", "Food")
      yield* focusIs("Apple")
      yield* focusedKey("ArrowDown")
      yield* focusIs("Açaí")
      yield* focusedKey("ArrowDown")
      yield* focusIs("Carrot")
    }),
  )

  it.live("finds by letters typed together, and steps on for one typed again", () =>
    Effect.gen(function* () {
      yield* app("listbox")
      yield* Testing.click("combobox", "Food")
      yield* focusIs("Apple")
      yield* focusedKey("a")
      yield* focusIs("Açaí")
      yield* focusedKey("a")
      yield* focusIs("Apricot")
      yield* focusedKey("p")
      yield* focusIs("Apricot")
      yield* focusedKey("b")
      yield* focusIs("Bread")
    }),
  )

  it.live("is chosen in by typing while it is shut, but not what is off", () =>
    Effect.gen(function* () {
      yield* app("listbox")

      const food = yield* Testing.find("combobox", "Food")

      yield* key(food, "c")
      yield* says("one", "carrot")
      expect(screen.queryByRole("listbox")).toBeNull()
      yield* Effect.sleep("700 millis")
      yield* key(food, "a")
      yield* key(food, "p")
      yield* key(food, "r")
      yield* Effect.sleep("30 millis")
      yield* says("one", "apple")
    }),
  )
})

describe("a listbox of several", () => {
  it.live("says nothing with nothing chosen and no placeholder", () =>
    Effect.gen(function* () {
      yield* app("bare multi listbox")

      expect((yield* Testing.find("combobox", "Food")).textContent).toBe("")
      expect(posted()).toEqual([])
    }),
  )

  it.live("ticks and unticks, stays open, and posts each", () =>
    Effect.gen(function* () {
      yield* app("multi listbox", { starts: ["carrot"] })

      const food = yield* Testing.find("combobox", "Food")

      expect(food.textContent).toBe("Carrot")
      expect(posted()).toEqual(["carrot"])
      yield* Testing.click("combobox", "Food")
      yield* focusIs("Carrot")

      const list = yield* Testing.find("listbox", "Food")

      expect(list.getAttribute("aria-multiselectable")).toBe("true")
      yield* Testing.click("option", "Apple")
      yield* says("many", "carrot,apple")
      expect(food.textContent).toBe("Carrot, Apple")
      expect(posted()).toEqual(["carrot", "apple"])
      yield* Testing.click("option", "Apricot")
      yield* Testing.click("option", "Carrot")
      yield* says("many", "apple")
      expect(screen.getByRole("option", { name: "Apple" }).getAttribute("aria-selected")).toBe(
        "true",
      )
      expect(screen.queryByRole("listbox")).not.toBeNull()
      yield* focusedKey("Escape")
      yield* key(food, "c")
      yield* Effect.sleep("30 millis")
      yield* says("many", "apple")
    }),
  )
})

describe("a combobox", () => {
  it.live("shows every choice until it is typed in, from the chosen one, and then its groups", () =>
    Effect.gen(function* () {
      yield* app("combobox", { start: "carrot" })

      const food = yield* Testing.find("combobox", "Food")

      yield* shows("Carrot")
      yield* key(food, "ArrowDown")
      yield* offers("Apple", "Açaí", "Apricot", "Carrot", "Bread")
      yield* Testing.eventually(() =>
        expect(
          screen.getByRole("option", { name: "Carrot" }).hasAttribute("data-highlighted"),
        ).toBe(true),
      )
      yield* Testing.fill("combobox", "Food", "ACAI")
      yield* offers("Açaí")
      expect(screen.getAllByRole("group").map((each) => each.getAttribute("aria-label"))).toEqual([
        "Fruit",
      ])
      yield* Testing.fill("combobox", "Food", "r")
      yield* offers("Apricot", "Carrot", "Bread")
    }),
  )

  it.live("is stepped through as it is shown, its groups together", () =>
    Effect.gen(function* () {
      yield* app("mixed combobox")

      const food = yield* Testing.find("combobox", "Food")

      yield* Testing.fill("combobox", "Food", "a")
      yield* offers("Apple", "Açaí", "Carrot")
      yield* key(food, "ArrowDown")
      yield* key(food, "Enter")
      yield* says("one", "acai")
    }),
  )

  it.live("does not choose what is off, and says when nothing matches", () =>
    Effect.gen(function* () {
      yield* app("combobox")

      const food = yield* Testing.find("combobox", "Food")

      yield* Testing.fill("combobox", "Food", "apri")
      yield* offers("Apricot")
      yield* key(food, "Enter")
      yield* Effect.sleep("20 millis")
      yield* says("one", "")
      expect(status()).toBe("")
      yield* Testing.fill("combobox", "Food", "kiwi")
      yield* Testing.eventually(() => expect(status()).toBe("Nothing like that"))
      yield* key(food, "Escape")
      yield* Testing.eventually(() => expect(status()).toBe(""))
    }),
  )

  it.live("shows what is chosen when its app answers late, and what its app sets", () =>
    Effect.gen(function* () {
      yield* app("combobox", { start: "carrot", answers: "late" })
      yield* Testing.fill("combobox", "Food", "app")
      yield* Testing.click("option", "Apple")
      yield* Testing.gone("listbox")
      yield* says("one", "carrot")
      yield* shows("Apple")
      yield* says("one", "apple")
      yield* Testing.click("button", "Set bread")
      yield* shows("Bread")
    }),
  )

  it.live("goes back to what it had when its app refuses", () =>
    Effect.gen(function* () {
      yield* app("combobox", { start: "carrot", answers: "never" })
      yield* Testing.fill("combobox", "Food", "app")
      yield* Testing.click("option", "Apple")
      yield* shows("Carrot")
      yield* says("one", "carrot")
    }),
  )

  it.live("is cleared by its button, which is there while there is something", () =>
    Effect.gen(function* () {
      yield* app("combobox", { start: "carrot" })

      const food = yield* Testing.find("combobox", "Food")

      yield* Testing.click("button", "Clear Food")
      yield* shows("")
      yield* says("one", "")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(food))
      expect(screen.queryByRole("button", { name: "Clear Food" })).toBeNull()
      yield* Testing.fill("combobox", "Food", "x")
      yield* Testing.find("button", "Clear Food")
    }),
  )

  it.live("takes a filter of its app's own, and a locale", () =>
    Effect.gen(function* () {
      yield* Effect.scoped(
        Effect.gen(function* () {
          yield* app("own filter")
          yield* Testing.fill("combobox", "Food", "e")
          yield* offers("Apple")
        }),
      )
      yield* app("turkish")
      yield* Testing.fill("combobox", "Food", "is")
      yield* Effect.sleep("30 millis")
      expect(labels()).toEqual([])
      yield* Testing.fill("combobox", "Food", "ıs")
      yield* offers("Isparta")
    }),
  )

  it.live("leaves the keys of text being composed", () =>
    Effect.gen(function* () {
      yield* app("combobox")

      const food = yield* Testing.find("combobox", "Food")

      yield* Testing.fill("combobox", "Food", "app")
      yield* offers("Apple")
      yield* key(food, "Enter", { isComposing: true })
      yield* Effect.sleep("20 millis")
      yield* says("one", "")
      yield* key(food, "Enter")
      yield* says("one", "apple")
    }),
  )
})

describe("a combobox of several", () => {
  it.live("gathers chips, stays open for more, and is emptied of what was typed", () =>
    Effect.gen(function* () {
      yield* app("multi combobox")

      const food = yield* Testing.find("combobox", "Food")

      yield* Testing.fill("combobox", "Food", "app")
      yield* key(food, "Enter")
      yield* says("many", "apple")
      yield* shows("")
      yield* offers("Apple", "Açaí", "Apricot", "Carrot", "Bread")
      expect(screen.getByRole("option", { name: "Apple" }).getAttribute("aria-selected")).toBe(
        "true",
      )
      expect(screen.getByRole("listbox").getAttribute("aria-multiselectable")).toBe("true")
      yield* Testing.click("option", "Bread")
      yield* says("many", "apple,bread")
      expect(screen.getByRole("option", { name: "Bread" }).getAttribute("aria-selected")).toBe(
        "true",
      )
      expect(posted()).toEqual(["apple", "bread"])
      yield* Testing.click("option", "Apple")
      yield* says("many", "bread")
    }),
  )

  it.live("loses a chip by its button, the last by Backspace, and all by clearing", () =>
    Effect.gen(function* () {
      yield* app("multi combobox", { starts: ["apple", "acai", "bread"] })

      const food = yield* Testing.find("combobox", "Food")

      yield* Testing.click("button", "Remove Apple")
      yield* says("many", "acai,bread")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(food))
      yield* Testing.fill("combobox", "Food", "x")
      yield* key(food, "Backspace")
      yield* Effect.sleep("20 millis")
      yield* says("many", "acai,bread")
      yield* Testing.fill("combobox", "Food", "")
      yield* key(food, "Backspace")
      yield* says("many", "acai")
      yield* Testing.click("button", "Clear Food")
      yield* says("many", "")
      expect(screen.queryByRole("button", { name: "Clear Food" })).toBeNull()
    }),
  )
})

describe("an autocomplete", () => {
  it.live("matches without accents and says when nothing matches", () =>
    Effect.gen(function* () {
      yield* app("autocomplete")
      yield* Testing.fill("combobox", "Food", "acai")
      yield* offers("Açaí")
      yield* Testing.fill("combobox", "Food", "zz")
      yield* Testing.eventually(() => expect(status()).toBe("No such food"))
    }),
  )
})
