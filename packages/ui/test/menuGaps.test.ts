import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Option, Schema } from "effect"
import * as Testing from "spar/testing"
import { Entry } from "../src/headless/Menu.ts"
import { foundFrom } from "../src/headless/typeahead.ts"
import { Bar, FullMenu, RightToLeft } from "./MenuGapsKit.tsx"

const key = (name: string, more: Readonly<Record<string, boolean>> = {}) =>
  Effect.sync(() =>
    fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...more }),
  )

const onItem = (name: string) =>
  Testing.eventually(() => expect(document.activeElement?.textContent).toBe(name))

const onMenu = (name: string) =>
  Testing.eventually(() => expect(document.activeElement).toBe(screen.getByRole("menu", { name })))

const did = (text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText("did").textContent).toBe(text))

const isOpen = (name: string) => screen.queryByRole("menu", { name }) !== null

const opens = (name: string) => Testing.eventually(() => expect(isOpen(name)).toBe(true))

const shuts = (name: string) => Testing.eventually(() => expect(isOpen(name)).toBe(false))

const opened = Effect.gen(function* () {
  yield* Testing.mount(FullMenu)
  yield* Testing.click("button", "File")
  yield* onMenu("File")
  yield* key("ArrowDown")
  yield* onItem("Open")
})

const enter = (name: string) =>
  Effect.flatMap(Testing.find("menuitem", name), (item) =>
    Effect.sync(() => fireEvent.pointerEnter(item)),
  )

const menu = (items: ReadonlyArray<unknown>) => ({ kind: "menu", label: "m", items })

describe("what a menu may hold", () => {
  it.live("steps over separators and stops at what is disabled, which does nothing", () =>
    Effect.gen(function* () {
      yield* opened
      yield* key("ArrowDown")
      yield* onItem("Print")

      const print = yield* Testing.find("menuitem", "Print")

      expect(print.getAttribute("aria-disabled")).toBe("true")
      expect(print.hasAttribute("data-disabled")).toBe(true)
      expect(print.hasAttribute("disabled")).toBe(false)
      expect((yield* Testing.find("menuitem", "Open")).hasAttribute("data-disabled")).toBe(false)
      yield* Effect.sync(() => fireEvent.click(print))
      yield* Effect.sleep("20 millis")
      yield* did("")
      expect(isOpen("File")).toBe(true)
      yield* key("ArrowDown")
      yield* onItem("Wrap lines")
      expect(screen.getAllByRole("separator").length).toBe(1)
      yield* key("ArrowUp")
      yield* key("ArrowUp")
      yield* key("ArrowUp")
      yield* onItem("Nothing here")
    }),
  )

  it.live("opens from the trigger on its first item with ArrowDown and its last with ArrowUp", () =>
    Effect.gen(function* () {
      yield* Testing.mount(FullMenu)

      const trigger = yield* Testing.find("button", "File")

      yield* Effect.sync(() => trigger.focus())
      yield* key("ArrowUp")
      yield* onItem("Nothing here")
      yield* key("Home")
      yield* onItem("Open")
      yield* key("ArrowDown")
      yield* onItem("Print")
      yield* key("Escape")
      yield* shuts("File")
      yield* Effect.sync(() => trigger.focus())
      yield* key("ArrowDown")
      yield* onItem("Open")
      yield* key("End")
      yield* onItem("Nothing here")
      yield* key("Escape")
      yield* shuts("File")
      yield* Effect.sync(() => trigger.focus())
      yield* key("ArrowUp")
      yield* onItem("Nothing here")
      yield* key("Escape")
      yield* shuts("File")
      yield* Testing.click("button", "File")
      yield* onMenu("File")
      yield* key("End")
      yield* onItem("Nothing here")
      yield* key("Escape")
      yield* shuts("File")
      yield* Testing.click("button", "File")
      yield* onMenu("File")
      yield* key("ArrowUp")
      yield* onItem("Nothing here")
      yield* key("Escape")
      yield* shuts("File")
      yield* Testing.click("button", "File")
      yield* onMenu("File")
      yield* key("Home")
      yield* onItem("Open")
      yield* key("Escape")
      yield* shuts("File")
      yield* Testing.click("button", "File")
      yield* onMenu("File")
      yield* key("p")
      yield* onItem("Print")
      yield* key("Escape")
      yield* shuts("File")
      yield* Testing.click("button", "File")
      yield* onMenu("File")
      yield* key("Tab")
      yield* shuts("File")
      yield* Testing.click("button", "File")
      yield* onMenu("File")
      yield* Effect.sync(() => trigger.focus())
      yield* key("x")
      expect(isOpen("File")).toBe(true)
    }),
  )

  it("has a Schema, menus in menus included", () => {
    const is = Schema.is(Entry)
    const item = { label: "a", onChoose: Effect.void }

    expect([item, menu([]), menu([item, menu([item])])].map((each) => is(each))).toEqual([
      true,
      true,
      true,
    ])
    expect([menu([menu([1])]), { label: "a" }, { kind: "other" }].map((each) => is(each))).toEqual([
      false,
      false,
      false,
    ])
  })

  it.live("ticks and unticks, and chooses one of several, and stays open for more", () =>
    Effect.gen(function* () {
      yield* opened

      const wrap = yield* Testing.find("menuitemcheckbox", "Wrap lines")
      const locked = yield* Testing.find("menuitemcheckbox", "Locked")
      const large = yield* Testing.find("menuitemradio", "Large")

      expect(wrap.getAttribute("aria-checked")).toBe("false")
      yield* Effect.sync(() => fireEvent.click(wrap))
      yield* Testing.eventually(() => expect(wrap.getAttribute("aria-checked")).toBe("true"))
      yield* Effect.sync(() => fireEvent.click(locked))
      yield* Effect.sync(() => fireEvent.click(large))
      yield* Testing.eventually(() => expect(large.getAttribute("aria-checked")).toBe("true"))
      expect(
        screen.getByRole("menuitemradio", { name: "Small" }).getAttribute("aria-checked"),
      ).toBe("false")
      expect(large.closest('[role="group"]')?.getAttribute("aria-label")).toBe("Size")
      expect(isOpen("File")).toBe(true)
      yield* did("")
    }),
  )

  it.live("chooses in a group and closes, and has links that are links", () =>
    Effect.gen(function* () {
      yield* opened

      const guide = yield* Testing.find("menuitem", "Guide")
      const home = yield* Testing.find("menuitem", "Home page")

      expect(guide.closest('[role="group"]')?.getAttribute("aria-label")).toBe("Help")
      expect([home.localName, home.getAttribute("href")]).toEqual(["a", "#home"])
      yield* Effect.sync(() => fireEvent.click(home))
      yield* did("Home, ")
      yield* Effect.sync(() => fireEvent.click(guide))
      yield* did("Home, Guide, ")
      yield* shuts("File")
    }),
  )
})

describe("finding an item by typing", () => {
  it("goes round from the next one for a letter, and from this one for more", () => {
    const labels = ["Open", "Print", "Export", "Edit", "Exit"]

    expect(foundFrom(labels, "e", 2)).toEqual(Option.some(3))
    expect(foundFrom(labels, "E", 4)).toEqual(Option.some(2))
    expect(foundFrom(labels, "ex", 2)).toEqual(Option.some(2))
    expect(foundFrom(labels, "exi", 2)).toEqual(Option.some(4))
    expect(foundFrom(labels, "o", 4)).toEqual(Option.some(0))
    expect(foundFrom(labels, "z", 0)).toEqual(Option.none())
    expect(foundFrom([], "z", 0)).toEqual(Option.none())
  })

  it.live("takes letters typed together as one, and forgets them after a while", () =>
    Effect.gen(function* () {
      yield* opened
      yield* key("s")
      yield* onItem("Small")
      yield* key("h")
      yield* onItem("Share")
      yield* key("z")
      yield* Effect.sleep("20 millis")
      yield* onItem("Share")
      yield* Effect.sleep("700 millis")
      yield* key("w", { ctrlKey: true })
      yield* key(" ")
      yield* Effect.sleep("20 millis")
      yield* onItem("Share")
      yield* key("w")
      yield* onItem("Wrap lines")
    }),
  )
})

const atShare = Effect.gen(function* () {
  yield* opened
  yield* key("s")
  yield* key("h")
  yield* onItem("Share")
})

describe("a menu in a menu", () => {
  it.live("opens by the arrow that points to it, and shuts by the other, with the focus back", () =>
    Effect.gen(function* () {
      yield* atShare

      const share = yield* Testing.find("menuitem", "Share")

      expect(share.getAttribute("aria-haspopup")).toBe("menu")
      expect(share.getAttribute("aria-expanded")).toBe("false")
      yield* key("ArrowRight")
      yield* onItem("By mail")
      expect(share.getAttribute("aria-expanded")).toBe("true")
      expect(isOpen("File")).toBe(true)
      yield* key("ArrowDown")
      yield* key("ArrowDown")
      yield* onItem("More ways")
      yield* key("ArrowRight")
      yield* onItem("By pigeon")
      yield* key("ArrowRight")
      yield* Effect.sleep("20 millis")
      yield* onItem("By pigeon")
      yield* key("ArrowLeft")
      yield* onItem("More ways")
      expect(isOpen("Share")).toBe(true)
      yield* key("ArrowLeft")
      yield* onItem("Share")
      yield* shuts("Share")
      expect(isOpen("File")).toBe(true)
    }),
  )

  it.live("shuts alone by Escape, and everything shuts by choosing or by Tab", () =>
    Effect.gen(function* () {
      yield* atShare
      yield* key("ArrowRight")
      yield* onItem("By mail")
      yield* key("Escape")
      yield* onItem("Share")
      expect(isOpen("File")).toBe(true)
      yield* Testing.click("menuitem", "Share")
      yield* onItem("By mail")
      yield* key("ArrowRight")
      yield* key("ArrowDown")
      yield* onItem("By link")
      yield* Testing.click("menuitem", "By link")
      yield* did("By link, ")
      yield* shuts("File")
      yield* Testing.click("button", "File")
      yield* onMenu("File")
      yield* key("s")
      yield* key("h")
      yield* onItem("Share")
      yield* key("ArrowRight")
      yield* onItem("By mail")
      yield* key("Tab")
      yield* shuts("File")
    }),
  )

  it.live(
    "opens under the pointer and leaves the focus, shuts for another, and keeps while in",
    () =>
      Effect.gen(function* () {
        yield* opened
        yield* enter("Share")
        yield* onItem("Share")
        yield* opens("Share")
        yield* onItem("Share")
        yield* enter("Export")
        yield* opens("Export")
        yield* shuts("Share")
        yield* enter("Open")
        yield* Effect.sync(() =>
          fireEvent.pointerEnter(screen.getByRole("menu", { name: "Export" })),
        )
        yield* Effect.sleep("200 millis")
        expect(isOpen("Export")).toBe(true)
        yield* enter("Open")
        yield* shuts("Export")
        yield* enter("Share")
        yield* opens("Share")
        yield* onItem("Share")
        yield* key("ArrowRight")
        yield* onItem("By mail")
      }),
  )

  it.live("with nothing in it opens, and takes no focus", () =>
    Effect.gen(function* () {
      yield* opened
      yield* enter("Nothing here")
      yield* opens("Nothing here")
      yield* key("ArrowRight")
      yield* Effect.sleep("20 millis")
      yield* onItem("Nothing here")
    }),
  )

  it.live("shuts with what opened it when a press is outside them both", () =>
    Effect.gen(function* () {
      yield* atShare
      yield* key("ArrowRight")
      yield* onItem("By mail")
      yield* Effect.sync(() => fireEvent.pointerDown(screen.getByLabelText("did")))
      yield* shuts("Share")
      yield* shuts("File")
    }),
  )

  it.live("in a menubar, the far arrow goes on to the next menu", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Bar)

      const file = yield* Testing.find("menuitem", "File")

      yield* Effect.sync(() => file.focus())
      yield* key("ArrowDown")
      yield* onItem("Open")
      yield* key("s")
      yield* key("h")
      yield* onItem("Share")
      yield* key("ArrowRight")
      yield* onItem("By mail")
      yield* key("ArrowRight")
      yield* onItem("Undo")
      expect(isOpen("File")).toBe(false)
    }),
  )

  it.live("opens by the left arrow where reading goes right to left", () =>
    Effect.gen(function* () {
      yield* Testing.mount(RightToLeft)
      yield* Testing.click("button", "File")
      yield* onMenu("File")
      yield* key("s")
      yield* key("h")
      yield* onItem("Share")
      yield* key("ArrowLeft")
      yield* onItem("By mail")
      yield* key("ArrowRight")
      yield* onItem("Share")
    }),
  )
})
