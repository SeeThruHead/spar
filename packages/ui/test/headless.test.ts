import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Option } from "effect"
import { View } from "spar"
import type { Element } from "spar"
import * as Testing from "spar/testing"
import { Menu, Popover } from "../src/index.ts"
import { Controlled, OwnDialog, OwnMenu, OwnPopover, PageView } from "./HeadlessKit.tsx"
import type { Allows } from "./HeadlessKit.tsx"
import { TextView } from "./KitView.tsx"

const nodeOf = (selector: string) =>
  Option.getOrElse(Option.fromNullishOr(document.querySelector(selector)), () => document.body)

const attributesOf = (selector: string) =>
  Object.fromEntries(
    [...nodeOf(selector).attributes]
      .filter(({ name }) => name !== "class" && name !== "aria-label")
      .map(({ name, value }) => [name, value]),
  )

const key = (name: string) =>
  Effect.sync(() => fireEvent.keyDown(document.activeElement ?? document.body, { key: name }))

const on = (selector: string, event: string) =>
  Effect.sync(() =>
    fireEvent(nodeOf(selector), new Event(event, { bubbles: true, cancelable: true })),
  )

const askedIs = (text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText("asked").textContent).toBe(text))

const allow: Allows = () => true

const refuse: Allows = () => false

const page = <R>(content: Effect.Effect<Element, never, R>) =>
  Testing.mount(
    Effect.fn("Page")(function* () {
      return { content: yield* content }
    }, Effect.map(PageView)),
  )

const app = (name: string, start: string, allows: Allows) =>
  page(View.mount(Controlled, { name, start, allows }))

const isGone = (role: string) =>
  Testing.eventually(() => expect(screen.queryByRole(role)).toBeNull())

describe("a styled component is its headless one with classes", () => {
  it.live("a popover", () =>
    Effect.gen(function* () {
      const own = yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Testing.mount(OwnPopover)
          yield* Testing.click("button", "Share")
          yield* Testing.find("dialog", "Sharing")

          return [attributesOf("button"), attributesOf("[role=dialog]")]
        }),
      )

      yield* page(
        View.mount(Popover, {
          label: "Sharing",
          text: "Share",
          content: TextView({ text: "Anyone with the link" }),
        }),
      )
      yield* Testing.click("button", "Sharing")
      yield* Testing.find("dialog", "Sharing")
      expect([attributesOf("button"), attributesOf("[role=dialog]")]).toEqual(own)
      expect(own[1]?.["style"]).toContain("position: fixed")
      expect(own[1]?.["data-state"]).toBe("open")
    }),
  )

  it.live("a menu", () =>
    Effect.gen(function* () {
      const own = yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Testing.mount(OwnMenu)
          yield* Testing.click("button", "Actions")
          yield* Testing.find("menu", "Actions")

          return [
            attributesOf("button"),
            attributesOf("[role=menu]"),
            attributesOf("[role=menuitem]"),
          ]
        }),
      )

      yield* page(
        View.mount(Menu, {
          label: "Actions",
          text: "Actions",
          items: [
            { label: "Rename", onChoose: Effect.void },
            { label: "Delete", onChoose: Effect.void },
          ],
        }),
      )
      yield* Testing.click("button", "Actions")
      yield* Testing.find("menu", "Actions")
      expect([
        attributesOf("button"),
        attributesOf("[role=menu]"),
        attributesOf("[role=menuitem]"),
      ]).toEqual(own)
      expect(own[1]?.["style"]).toContain("position: fixed")
    }),
  )
})

describe("a dialog of an app's own elements", () => {
  it.live("is opened by its button, takes focus, and gives it back when closed any way", () =>
    Effect.gen(function* () {
      yield* page(View.mount(OwnDialog, { open: null }))

      const opener = yield* Testing.find("button", "Open")

      expect(opener.getAttribute("aria-expanded")).toBe("false")
      yield* Testing.click("button", "Open")

      const dialog = yield* Testing.find("dialog", "Rename")
      const done = yield* Testing.find("button", "Done")

      expect(dialog.getAttribute("aria-modal")).toBe("true")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(done))
      yield* Testing.click("button", "Done")
      yield* isGone("dialog")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(opener))
      yield* Testing.click("button", "Open")
      yield* Testing.find("dialog", "Rename")
      yield* Effect.sync(() => fireEvent.click(dialog))
      yield* key("Escape")
      yield* isGone("dialog")
      yield* Testing.click("button", "Open")
      yield* Testing.find("dialog", "Rename")
      yield* on("[data-backdrop]", "click")
      yield* isGone("dialog")
    }),
  )
})

describe("a component whose app holds its state", () => {
  it.live("opens and closes as its app says, and says why it asks", () =>
    Effect.gen(function* () {
      yield* app("popover", "false", allow)
      yield* Testing.click("button", "Sharing")
      yield* Testing.find("dialog", "Sharing")
      yield* askedIs("true press, ")
      yield* key("Escape")
      yield* isGone("dialog")
      yield* askedIs("true press, false escape, ")
    }),
  )

  it.live("a popover kept open keeps the focus it has", () =>
    Effect.gen(function* () {
      yield* app("popover", "true", refuse)

      const panel = yield* Testing.find("dialog", "Sharing")

      yield* Testing.eventually(() => expect(document.activeElement).toBe(panel))
      yield* key("Escape")
      yield* askedIs("false escape, ")
      yield* on("output", "pointerdown")
      yield* askedIs("false escape, false outside, ")
      expect(document.activeElement).toBe(panel)
      expect(screen.queryByRole("dialog")).not.toBeNull()
    }),
  )

  it.live("a popover kept shut stays shut", () =>
    Effect.gen(function* () {
      yield* app("popover", "false", refuse)
      yield* Testing.click("button", "Sharing")
      yield* askedIs("true press, ")
      expect(screen.queryByRole("dialog")).toBeNull()
    }),
  )

  it.live("a menu asks to close when an item is chosen, on Tab and on Escape", () =>
    Effect.gen(function* () {
      yield* app("menu", "true", refuse)
      yield* Testing.find("menuitem", "Rename")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(screen.getByRole("menu")))
      yield* Testing.click("menuitem", "Rename")
      yield* key("Tab")
      yield* key("Escape")
      yield* askedIs("false choose, false key, false escape, ")
      expect(screen.queryByRole("menu")).not.toBeNull()
    }),
  )

  it.live("a context menu asks to open where it was asked for", () =>
    Effect.gen(function* () {
      yield* app("context", "false", allow)
      yield* on("[role=group]", "contextmenu")
      yield* Testing.find("menu", "Area")
      yield* key("Escape")
      yield* isGone("menu")
      yield* askedIs("true press, false escape, ")
    }),
  )

  it.live("a preview asks when the pointer comes and goes, and when Escape is pressed", () =>
    Effect.gen(function* () {
      yield* app("preview", "false", allow)
      yield* Effect.sync(() => fireEvent.pointerEnter(nodeOf("a")))
      yield* Testing.findText("Content")
      yield* Effect.sync(() => fireEvent.pointerLeave(nodeOf("a")))
      yield* askedIs("true hover, false hover, ")
      yield* Effect.sync(() => fireEvent.focus(nodeOf("a")))
      yield* askedIs("true hover, false hover, true focus, ")
      yield* key("Escape")
      yield* askedIs("true hover, false hover, true focus, false escape, ")
    }),
  )

  it.live("a tooltip asks on focus and on Escape", () =>
    Effect.gen(function* () {
      yield* app("tooltip", "false", allow)
      yield* Effect.sync(() => fireEvent.focus(nodeOf("button")))
      yield* Testing.find("tooltip")
      yield* Effect.sync(() => fireEvent.keyDown(nodeOf("button"), { key: "Escape" }))
      yield* isGone("tooltip")
      yield* askedIs("true focus, false escape, ")
    }),
  )

  it.live("a menubar asks for the menu it opens, and for none when one closes", () =>
    Effect.gen(function* () {
      yield* app("menubar", "", (next) => next !== "edit")
      yield* Testing.click("menuitem", "File")
      yield* Testing.find("menu", "File")
      yield* key("ArrowRight")
      yield* askedIs("file press, edit key, ")
      expect(screen.queryByRole("menu", { name: "File" })).not.toBeNull()
      yield* key("Escape")
      yield* isGone("menu")
      yield* Testing.eventually(() => expect(document.activeElement?.textContent).toBe("File"))
      yield* askedIs("file press, edit key,  escape, ")
    }),
  )

  it.live("a menubar whose menu is kept open keeps the focus in it", () =>
    Effect.gen(function* () {
      yield* app("menubar", "file", refuse)
      yield* Testing.find("menu", "File")
      yield* Testing.eventually(() => expect(document.activeElement?.textContent).toBe("Rename"))
      yield* key("Escape")
      yield* askedIs(" escape, ")
      expect(document.activeElement?.textContent).toBe("Rename")
    }),
  )

  it.live("a dialog kept open keeps the focus in it", () =>
    Effect.gen(function* () {
      yield* app("dialog", "true", refuse)

      const done = yield* Testing.find("button", "Done")

      yield* Testing.eventually(() => expect(document.activeElement).toBe(done))
      yield* Testing.click("button", "Done")
      yield* key("Escape")
      yield* on("[data-backdrop]", "click")
      yield* askedIs("false press, false escape, false outside, ")
      expect(document.activeElement).toBe(done)
    }),
  )
})
