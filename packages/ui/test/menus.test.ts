import { describe, expect, it, vi } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import * as Testing from "spar/testing"
import { numberOf, steppedBy } from "../src/headless/NumberField.ts"
import { Editor, Files, Notes, Seats, SiteNav } from "./MenusKit.tsx"

const key = (name: string) =>
  Effect.sync(() => {
    const active = document.activeElement

    return active === null || fireEvent.keyDown(active, { key: name })
  })

const focused = (name: string) =>
  Testing.eventually(() => expect(document.activeElement?.textContent).toBe(name))

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const anchorAt = () => {
  const style = document.querySelector<HTMLElement>(".spar-context-anchor")?.style

  return [style?.left, style?.top]
}

describe("a context menu", () => {
  it.live("opens where it was asked for, and a choice closes it and gives focus back", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Files)

      const area = yield* Testing.find("group", "File")

      expect(screen.queryByRole("menu")).toBeNull()
      expect(fireEvent.contextMenu(area, { clientX: 30, clientY: 40 })).toBe(false)
      yield* Testing.find("menu", "File")
      expect(anchorAt()).toEqual(["30px", "40px"])
      yield* focused("Open")
      yield* key("ArrowDown")
      yield* focused("Rename")
      yield* Testing.click("menuitem", "Rename")
      yield* Testing.gone("menu")
      yield* says("Did", "Rename")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(area))
    }),
  )

  it.live("opens at the area's corner from the keyboard, and Escape closes it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Files)

      const area = yield* Testing.find("group", "File")

      expect(area.getAttribute("tabindex")).toBe("0")
      yield* Effect.sync(() => {
        vi.spyOn(area, "getBoundingClientRect").mockReturnValue(
          DOMRect.fromRect({ x: 12, y: 34, width: 5, height: 5 }),
        )
        fireEvent.contextMenu(area, { clientX: 0, clientY: 0 })
      })
      yield* Testing.find("menu", "File")
      expect(anchorAt()).toEqual(["12px", "34px"])
      yield* key("Escape")
      yield* Testing.gone("menu")
      yield* says("Did", "nothing")
      yield* Effect.sync(() => fireEvent.contextMenu(area, { clientX: 7, clientY: 0 }))
      yield* Testing.find("menu", "File")
      expect(anchorAt()).toEqual(["7px", "0px"])
    }),
  )
})

const expanded = () =>
  ["Docs", "More"].map((name) => screen.getByRole("button", { name }).getAttribute("aria-expanded"))

describe("a navigation menu", () => {
  it.live("opens one list of links at a time, and a link closes it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(SiteNav)
      yield* Testing.find("navigation", "Site")
      expect(expanded()).toEqual(["false", "false"])
      expect(screen.queryAllByRole("link")).toEqual([])
      yield* Testing.click("button", "Docs")
      yield* Testing.eventually(() => expect(expanded()).toEqual(["true", "false"]))
      expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Guides", "Api"])
      yield* Testing.click("button", "More")
      yield* Testing.eventually(() => expect(expanded()).toEqual(["false", "true"]))
      yield* Testing.click("link", "Blog")
      yield* says("Went", "Blog")
      yield* Testing.eventually(() => expect(expanded()).toEqual(["false", "false"]))
      yield* Testing.click("button", "More")
      yield* Testing.click("button", "More")
      yield* Testing.eventually(() => expect(expanded()).toEqual(["false", "false"]))
    }),
  )

  it.live("moves along with the arrows, opens with the down arrow, and Escape goes back", () =>
    Effect.gen(function* () {
      yield* Testing.mount(SiteNav)

      const docs = yield* Testing.find("button", "Docs")

      yield* Effect.sync(() => docs.focus())
      expect(yield* key("ArrowDown")).toBe(false)
      yield* Testing.eventually(() => expect(expanded()).toEqual(["true", "false"]))

      const guides = yield* Testing.find("link", "Guides")

      yield* Effect.sync(() => guides.focus())
      yield* key("x")
      expect(expanded()).toEqual(["true", "false"])
      yield* key("Escape")
      yield* focused("Docs")
      yield* Testing.eventually(() => expect(expanded()).toEqual(["false", "false"]))
      yield* key("ArrowDown")
      expect(yield* key("ArrowRight")).toBe(false)
      yield* focused("More")
      yield* Testing.eventually(() => expect(expanded()).toEqual(["false", "false"]))
      expect(yield* key("ArrowUp")).toBe(true)
      yield* focused("More")
      yield* key("Home")
      yield* focused("Docs")
    }),
  )

  it.live("closes on a press elsewhere, and not on one inside", () =>
    Effect.gen(function* () {
      yield* Testing.mount(SiteNav)
      yield* Testing.click("button", "Docs")

      const guides = yield* Testing.find("link", "Guides")

      yield* Effect.sync(() => fireEvent.pointerDown(guides))
      yield* Effect.sleep("10 millis")
      expect(expanded()).toEqual(["true", "false"])
      yield* Effect.sync(() => fireEvent.pointerDown(document.body))
      yield* Testing.eventually(() => expect(expanded()).toEqual(["false", "false"]))
    }),
  )
})

const stops = () => screen.getAllByRole("button").map((button) => button.getAttribute("tabindex"))

describe("a toolbar", () => {
  it.live("is one stop for Tab, and the arrows go through its groups", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Editor)

      const bar = yield* Testing.find("toolbar", "Text")
      const bold = yield* Testing.find("button", "Bold")

      expect(bar.querySelectorAll(".spar-toolbar-group").length).toBe(2)
      expect(stops()).toEqual(["0", "-1", "-1"])
      yield* Effect.sync(() => bold.focus())
      expect(yield* key("ArrowRight")).toBe(false)
      yield* focused("Undo")
      yield* Testing.eventually(() => expect(stops()).toEqual(["-1", "0", "-1"]))
      yield* key("End")
      yield* focused("Redo")
      yield* key("ArrowRight")
      yield* focused("Bold")
      expect(yield* key("x")).toBe(true)
    }),
  )

  it.live("runs a tool, and says which are pressed and which cannot be", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Editor)

      const bold = yield* Testing.find("button", "Bold")
      const undo = yield* Testing.find("button", "Undo")

      expect([bold, undo].map((tool) => tool.getAttribute("aria-pressed"))).toEqual(["false", null])
      yield* Testing.click("button", "Bold")
      yield* Testing.eventually(() => expect(bold.getAttribute("aria-pressed")).toBe("true"))
      yield* Testing.click("button", "Redo")
      yield* says("Did", "redone")
    }),
  )
})

describe("a scroll area", () => {
  it.live("is a named place that takes focus, so the keyboard can scroll it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Notes)

      const area = yield* Testing.find("region", "Notes")

      expect(area.getAttribute("tabindex")).toBe("0")
      expect(area.style.maxBlockSize).toBe("10rem")
      expect(area.textContent).toBe("A long note")
    }),
  )
})

const bounds = { min: -5, max: 5, step: 0.1 }

describe("a number field", () => {
  it("reads a number, and only a number", () => {
    expect(["2", " 2.5 ", "-3", "1e2", "", "  ", "two", "2x", "Infinity"].map(numberOf)).toEqual([
      2,
      2.5,
      -3,
      100,
      null,
      null,
      null,
      null,
      null,
    ])
  })

  it("steps without the error of binary fractions, and stays inside its ends", () => {
    expect(steppedBy("0.1", 2, bounds)).toBe("0.3")
    expect(steppedBy("0.30", -3, bounds)).toBe("0")
    expect(steppedBy("1.25", 1, bounds)).toBe("1.35")
    expect(steppedBy("4.95", 1, bounds)).toBe("5")
    expect(steppedBy("-99", -1, bounds)).toBe("-5")
    expect(steppedBy("", 1, bounds)).toBe("0")
    expect(steppedBy("what", 1, { min: 3, max: 9, step: 1 })).toBe("3")
    expect(steppedBy("100", 1, { min: 0, max: 1000, step: 1 })).toBe("101")
    expect(steppedBy("0.0000001", 1, { min: 0, max: 1, step: 0.0000001 })).toBe("2e-7")
  })

  it.prop(
    "any steps up and back come back, where there is room for them",
    [
      Schema.Int.check(Schema.isBetween({ minimum: -100, maximum: 100 })),
      Schema.Int.check(Schema.isBetween({ minimum: -50, maximum: 50 })),
    ],
    ([from, by]) => {
      const wide = { min: -1000, max: 1000, step: 0.01 }
      const text = String(from / 100)

      expect(steppedBy(steppedBy(text, by, wide), -by, wide)).toBe(text === "-0" ? "0" : text)
    },
  )

  it.live("steps with its buttons and keys, and says its value and its ends", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Seats)

      const input = yield* Testing.find("spinbutton", "Seats")
      const now = () => input.getAttribute("aria-valuenow")

      expect([
        now(),
        input.getAttribute("aria-valuemin"),
        input.getAttribute("aria-valuemax"),
      ]).toEqual(["2", "0", "20"])
      yield* Testing.click("button", "More Seats")
      yield* says("Shown", "[2.5]")
      yield* Testing.click("button", "Less Seats")
      yield* Testing.click("button", "Less Seats")
      yield* says("Shown", "[1.5]")
      yield* Effect.sync(() => input.focus())
      expect(yield* key("ArrowUp")).toBe(false)
      yield* says("Shown", "[2]")
      yield* key("PageUp")
      yield* says("Shown", "[7]")
      yield* key("PageDown")
      yield* key("ArrowDown")
      yield* says("Shown", "[1.5]")
      yield* key("End")
      yield* says("Shown", "[20]")
      yield* key("Home")
      yield* says("Shown", "[0]")
      expect(yield* key("5")).toBe(true)
      yield* Testing.fill("spinbutton", "Seats", "")
      yield* Testing.eventually(() => expect(now()).toBeNull())
    }),
  )

  it.live("says the field's problem once it is left", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Seats)
      yield* Testing.fill("spinbutton", "Seats", "13")

      const input = yield* Testing.find("spinbutton", "Seats")

      yield* Effect.sync(() => fireEvent.blur(input))
      yield* Testing.findText("Not thirteen")
    }),
  )
})
