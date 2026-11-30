import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { pulled } from "../src/Drawer.tsx"
import { facing } from "../src/roving.ts"
import { Bar, Details, Drawers, LeftToRight, Linked, RightToLeft, Trip } from "./LayersKit.tsx"

const key = (name: string) =>
  Effect.sync(() => {
    const active = document.activeElement

    return active === null || fireEvent.keyDown(active, { key: name })
  })

const focused = (name: string) =>
  Testing.eventually(() => expect(document.activeElement?.textContent).toBe(name))

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const expandedOf = (role: string, name: string) =>
  screen.getByRole(role, { name }).getAttribute("aria-expanded")

describe("a collapsible", () => {
  it.live("is closed or open as it starts, and a press turns it over", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Details)

      const more = yield* Testing.find("button", "More")
      const panel = document.querySelector("#one-content")

      expect([more.getAttribute("aria-controls"), panel]).toEqual(["one-content", panel])
      expect([expandedOf("button", "More"), expandedOf("button", "Less")]).toEqual([
        "false",
        "true",
      ])
      expect(panel).toHaveProperty("hidden", true)
      expect(document.querySelector("#two-content")).toHaveProperty("hidden", false)
      yield* Testing.click("button", "More")
      yield* Testing.eventually(() => expect(panel).toHaveProperty("hidden", false))
      expect(panel?.textContent).toBe("Kept out")
      yield* Testing.click("button", "More")
      yield* Testing.eventually(() => expect(panel).toHaveProperty("hidden", true))
    }),
  )
})

const bar = () =>
  ["File", "Edit", "View"].map((name) =>
    screen
      .getAllByRole("menuitem", { name })
      .map((item) => `${item.getAttribute("aria-expanded")} ${item.getAttribute("tabindex")}`)
      .join(),
  )

describe("a menubar", () => {
  it.live("is one stop for Tab, and the arrows move along it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Bar)
      yield* Testing.find("menubar", "Document")
      expect(bar()).toEqual(["false 0", "false -1", "false -1"])

      const file = yield* Testing.find("menuitem", "File")

      yield* Effect.sync(() => file.focus())
      expect(yield* key("ArrowRight")).toBe(false)
      yield* focused("Edit")
      yield* Testing.eventually(() => expect(bar()).toEqual(["false -1", "false 0", "false -1"]))
      yield* key("End")
      yield* focused("View")
      yield* key("ArrowRight")
      yield* focused("File")
      expect(yield* key("x")).toBe(true)
      expect(screen.queryByRole("menu")).toBeNull()
    }),
  )

  it.live("opens a menu downwards, goes across to the next, and gives focus back", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Bar)

      const file = yield* Testing.find("menuitem", "File")

      yield* Effect.sync(() => file.focus())
      expect(yield* key("ArrowDown")).toBe(false)
      yield* Testing.find("menu", "File")
      yield* focused("New")
      yield* key("ArrowDown")
      yield* focused("Open")
      yield* key("ArrowRight")
      yield* Testing.find("menu", "Edit")
      yield* focused("Undo")
      expect(screen.getAllByRole("menu")).toHaveLength(1)
      yield* key("ArrowLeft")
      yield* Testing.find("menu", "File")
      yield* focused("New")
      yield* key("ArrowLeft")
      yield* Testing.find("menu", "View")
      yield* focused("Zoom")
      yield* key("Escape")
      yield* Testing.gone("menu")
      yield* focused("View")
      yield* key("ArrowUp")
      yield* Testing.find("menu", "View")
      yield* Testing.click("menuitem", "Zoom")
      yield* says("Did", "Zoom")
      yield* Testing.gone("menu")
    }),
  )

  it.live("opens by a press, and by passing over while one is open", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Bar)

      const edit = yield* Testing.find("menuitem", "Edit")

      yield* Effect.sync(() => fireEvent.pointerEnter(edit))
      yield* Effect.sleep("10 millis")
      expect(screen.queryByRole("menu")).toBeNull()
      yield* Testing.click("menuitem", "File")
      yield* Testing.find("menu", "File")
      yield* Effect.sync(() => fireEvent.pointerEnter(edit))
      yield* Testing.find("menu", "Edit")
      yield* Effect.sync(() => fireEvent.pointerEnter(edit))
      yield* Effect.sleep("10 millis")
      expect(screen.getAllByRole("menu")).toHaveLength(1)
      yield* Testing.click("menuitem", "Edit")
      yield* Testing.gone("menu")
    }),
  )
})

const grip = () => document.querySelector<HTMLElement>(".spar-drawer-grip")

const shift = () => document.querySelector<HTMLElement>(".spar-drawer")?.style.transform

const pointer = (
  type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel",
  x: number,
  y: number,
) =>
  Effect.sync(() => {
    const node = grip()

    return node === null || fireEvent[type](node, { clientX: x, clientY: y })
  })

describe("a drawer", () => {
  it("is pulled only towards its own side", () => {
    expect([pulled("bottom", 10, 40), pulled("bottom", 10, 0)]).toEqual([30, 0])
    expect([pulled("right", 10, 40), pulled("top", 10, 0), pulled("top", 10, 20)]).toEqual([
      30, 10, 0,
    ])
    expect([pulled("left", 100, 40), pulled("left", 100, 140)]).toEqual([60, 0])
  })

  it.live("is a modal dialog, named and closed as one", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Drawers)
      yield* Testing.click("button", "Bottom")

      const dialog = yield* Testing.find("dialog", "From the bottom")

      expect([dialog.getAttribute("aria-modal"), dialog.getAttribute("data-side")]).toEqual([
        "true",
        "bottom",
      ])
      yield* focused("Close")
      yield* Effect.sync(() => fireEvent.click(dialog))
      yield* Effect.sleep("10 millis")
      expect(screen.queryByRole("dialog")).toBe(dialog)
      yield* key("Escape")
      yield* Testing.gone("dialog")
      yield* Testing.click("button", "Left")
      yield* Testing.find("dialog", "From the left")
      yield* Effect.sync(() =>
        fireEvent.click(document.querySelector(".spar-backdrop") ?? document),
      )
      yield* Testing.gone("dialog")
    }),
  )

  it.live("follows a swipe, goes back from a short one and closes on a long one", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Drawers)
      yield* Testing.click("button", "Bottom")
      yield* Testing.find("dialog", "From the bottom")
      yield* pointer("pointerMove", 0, 50)
      yield* Effect.sleep("10 millis")
      expect(shift()).toBe("")
      yield* pointer("pointerDown", 0, 100)
      yield* pointer("pointerMove", 0, 130)
      yield* Testing.eventually(() => expect(shift()).toBe("translateY(30px)"))
      yield* pointer("pointerMove", 0, 60)
      yield* Testing.eventually(() => expect(shift()).toBe(""))
      yield* pointer("pointerMove", 0, 180)
      yield* Testing.eventually(() => expect(shift()).toBe("translateY(80px)"))
      yield* pointer("pointerUp", 0, 180)
      yield* Testing.eventually(() => expect(shift()).toBe(""))
      yield* pointer("pointerUp", 0, 500)
      yield* Effect.sleep("10 millis")
      expect(screen.queryByRole("dialog")).not.toBeNull()
      yield* pointer("pointerDown", 0, 100)
      yield* Testing.eventually(() => expect(shift()).toBe(""))
      yield* pointer("pointerMove", 0, 181)
      yield* Testing.eventually(() => expect(shift()).toBe("translateY(81px)"))
      yield* pointer("pointerUp", 0, 181)
      yield* Testing.gone("dialog")
    }),
  )

  it.live("is swiped sideways when it comes from a side", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Drawers)
      yield* Testing.click("button", "Left")
      yield* Testing.find("dialog", "From the left")
      yield* pointer("pointerDown", 200, 0)
      yield* pointer("pointerMove", 150, 400)
      yield* Testing.eventually(() => expect(shift()).toBe("translateX(-50px)"))
      yield* pointer("pointerCancel", 150, 400)
      yield* Testing.eventually(() => expect(shift()).toBe(""))
      expect(screen.queryByRole("dialog")).not.toBeNull()
    }),
  )
})

const card = () => document.querySelector(".spar-popover")

describe("a preview card", () => {
  it.live("opens after its link is hovered for a while, and stays while it is", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Linked)

      const link = yield* Testing.find("link", "The report")

      yield* Effect.sync(() => fireEvent.pointerEnter(link))
      expect(card()).toBeNull()
      yield* Testing.eventually(() => expect(card()?.textContent).toBe("A summary"))
      yield* Effect.sync(() => fireEvent.pointerLeave(link))
      yield* Effect.sync(() => fireEvent.pointerEnter(card() ?? document))
      yield* Effect.sleep("80 millis")
      expect(card()).not.toBeNull()
      yield* Effect.sync(() => fireEvent.pointerLeave(card() ?? document))
      yield* Testing.eventually(() => expect(card()).toBeNull())
    }),
  )

  it.live("does not open for a link passed over, opens on focus, and Escape closes it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Linked)

      const link = yield* Testing.find("link", "The report")

      yield* Effect.sync(() => fireEvent.pointerEnter(link))
      yield* Effect.sync(() => fireEvent.pointerLeave(link))
      yield* Effect.sleep("80 millis")
      expect(card()).toBeNull()
      yield* Effect.sync(() => fireEvent.focus(link))
      yield* Testing.eventually(() => expect(card()).not.toBeNull())
      yield* Effect.sync(() => fireEvent.keyDown(document, { key: "Escape" }))
      yield* Testing.eventually(() => expect(card()).toBeNull())
      yield* Effect.sync(() => fireEvent.focus(link))
      yield* Testing.eventually(() => expect(card()).not.toBeNull())
      yield* Effect.sync(() => fireEvent.blur(link))
      yield* Testing.eventually(() => expect(card()).toBeNull())
      yield* Testing.click("link", "The report")
      yield* says("Went", "there")
    }),
  )
})

const picked = () =>
  [...document.querySelectorAll('[aria-selected="true"] button')].map((day) => day.textContent)

describe("a range calendar", () => {
  it.live("shows the days that would be picked while the second is looked for", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trip)

      const sixteenth = yield* Testing.find("button", "Monday, November 16, 2026")
      const twelfth = yield* Testing.find("button", "Thursday, November 12, 2026")

      expect(picked()).toEqual(["10", "11"])
      yield* Effect.sync(() => fireEvent.pointerEnter(sixteenth))
      yield* Effect.sleep("10 millis")
      expect(picked()).toEqual(["10", "11"])
      yield* Testing.click("button", "Saturday, November 14, 2026")
      yield* Testing.eventually(() => expect(picked()).toEqual(["14"]))
      yield* Effect.sync(() => fireEvent.pointerEnter(sixteenth))
      yield* Testing.eventually(() => expect(picked()).toEqual(["14", "15", "16"]))
      yield* Effect.sync(() => fireEvent.pointerEnter(sixteenth))
      yield* Effect.sync(() => twelfth.focus())
      yield* Testing.eventually(() => expect(picked()).toEqual(["12", "13", "14"]))
      yield* says("Dates", "2026-11-10 2026-11-11")
      yield* Effect.sync(() => twelfth.click())
      yield* says("Dates", "2026-11-12 2026-11-14")
      yield* Testing.eventually(() => expect(picked()).toEqual(["12", "13", "14"]))
    }),
  )
})

const pressed = Effect.fnUntraced(function* (name: string) {
  const small = yield* Testing.find("button", "Small")

  yield* Effect.sync(() => small.focus())
  yield* key(name)
})

describe("a direction", () => {
  it("turns the sideways keys around, and no others", () => {
    expect(
      ["ArrowLeft", "ArrowRight", "ArrowUp", "Home"].map((name) => facing("rtl", name)),
    ).toEqual(["ArrowRight", "ArrowLeft", "ArrowUp", "Home"])
    expect(facing("ltr", "ArrowLeft")).toBe("ArrowLeft")
  })

  it.live("reaches the components inside it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(RightToLeft)
      yield* pressed("ArrowLeft")
      yield* focused("Medium")
      expect(document.querySelector("[dir]")?.getAttribute("dir")).toBe("rtl")
      yield* key("ArrowRight")
      yield* focused("Small")

      const one = yield* Testing.find("tab", "One")

      yield* Effect.sync(() => one.focus())
      yield* key("ArrowLeft")
      yield* focused("Two")
    }),
  )

  it.live("is left to right where it says so", () =>
    Effect.gen(function* () {
      yield* Testing.mount(LeftToRight)
      yield* pressed("ArrowLeft")
      yield* focused("Large")
    }),
  )
})
