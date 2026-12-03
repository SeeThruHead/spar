import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Palette } from "./CommandKit.tsx"

const box = () => screen.getByRole("combobox", { name: "Spotlight" })

const press = (key: string) => Effect.sync(() => fireEvent.keyDown(box(), { key }))

const options = () => screen.queryAllByRole("option").map((option) => option.textContent)

const active = () =>
  screen
    .queryAllByRole("option")
    .filter((option) => option.getAttribute("aria-selected") === "true")
    .map((option) => [
      option.textContent,
      option.id === box().getAttribute("aria-activedescendant"),
    ])

const chosen = () => screen.getByLabelText("Chosen").textContent

describe("a command palette", () => {
  it.live("lists what matches, steps and wraps, and Enter or a press chooses", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Palette({ locale: "en" }))

      const input = yield* Testing.find("combobox", "Spotlight")
      const list = yield* Testing.find("listbox", "Spotlight")

      expect([input.getAttribute("aria-controls"), input.getAttribute("aria-expanded")]).toEqual([
        list.id,
        "true",
      ])
      expect(options()).toEqual(["Home", "Settings", "Search docs", "Secret"])
      expect(input.getAttribute("aria-activedescendant")).toBeNull()

      yield* Effect.sync(() => fireEvent.keyDown(box(), { key: "ArrowDown", isComposing: true }))
      expect(active()).toEqual([])
      yield* press("ArrowUp")
      yield* Testing.eventually(() => expect(active()).toEqual([["Secret", true]]))
      yield* press("ArrowDown")
      yield* Testing.eventually(() => expect(active()).toEqual([["Home", true]]))

      yield* Testing.fill("combobox", "Spotlight", "se")
      yield* Testing.eventually(() =>
        expect(options()).toEqual(["Settings", "Search docs", "Secret"]),
      )
      expect(active()).toEqual([])
      yield* press("ArrowDown")
      yield* press("ArrowDown")
      yield* Testing.eventually(() => expect(active()).toEqual([["Search docs", true]]))
      yield* press("Enter")
      yield* Testing.eventually(() => expect(chosen()).toBe("search"))
      expect(input instanceof HTMLInputElement ? input.value : null).toBe("se")

      yield* Testing.click("option", "Settings")
      yield* Testing.eventually(() => expect(chosen()).toBe("settings"))
      yield* Testing.click("option", "Secret")
      expect(chosen()).toBe("settings")
      yield* press("ArrowDown")
      yield* Testing.eventually(() => expect(active()).toEqual([["Secret", true]]))
      yield* press("Enter")
      expect(chosen()).toBe("settings")
    }),
  )

  it.live("leaves Escape alone, says when nothing matches, and keeps to its limit", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Palette({ limit: 2, empty: "Nothing found" }))
      yield* Testing.find("combobox", "Spotlight")

      expect(options()).toEqual(["Home", "Settings"])
      expect(fireEvent.keyDown(box(), { key: "Escape" })).toBe(true)
      expect(fireEvent.keyDown(box(), { key: "x" })).toBe(true)
      yield* press("Enter")
      expect(chosen()).toBe("")

      yield* Testing.fill("combobox", "Spotlight", "zzz")
      yield* Testing.eventually(() => expect(options()).toEqual([]))
      expect(box().getAttribute("aria-expanded")).toBe("false")
      expect(screen.getByText("Nothing found").getAttribute("role")).toBe("status")
    }),
  )
})
