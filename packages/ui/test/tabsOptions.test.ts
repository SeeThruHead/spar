import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { OwnTabs } from "./TabsKit.tsx"

const key = (name: string) =>
  Effect.sync(() => fireEvent.keyDown(document.activeElement ?? document.body, { key: name }))

const focused = () => document.activeElement?.textContent

const selected = () =>
  screen
    .getAllByRole("tab")
    .filter((tab) => tab.getAttribute("aria-selected") === "true")
    .map((tab) => tab.textContent)

describe("tabs with options", () => {
  it.live("manual tabs move focus with the arrows of their orientation, and a press selects", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnTabs("manual", "horizontal"))

      const list = yield* Testing.find("tablist", "Parts")
      const one = yield* Testing.find("tab", "One")

      expect(list.getAttribute("aria-orientation")).toBe("horizontal")
      yield* Effect.sync(() => one.focus())
      yield* key("ArrowDown")
      expect(focused()).toBe("One")
      yield* key("ArrowRight")
      yield* Testing.eventually(() => expect(focused()).toBe("Two"))
      expect(selected()).toEqual(["One"])

      yield* key("ArrowRight")
      yield* Testing.eventually(() => expect(focused()).toBe("Three"))
      expect(screen.getByRole("tab", { name: "Three" }).getAttribute("aria-disabled")).toBe("true")
      yield* Testing.click("tab", "Three")
      expect(selected()).toEqual(["One"])

      yield* Testing.click("tab", "Two")
      yield* Testing.eventually(() => expect(selected()).toEqual(["Two"]))
    }),
  )

  it.live("automatic tabs select as they move, and a disabled tab takes focus only", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnTabs("automatic", "vertical"))

      const list = yield* Testing.find("tablist", "Parts")
      const one = yield* Testing.find("tab", "One")

      expect(list.getAttribute("aria-orientation")).toBe("vertical")
      yield* Effect.sync(() => one.focus())
      yield* key("ArrowRight")
      expect(focused()).toBe("One")
      yield* key("ArrowDown")
      yield* Testing.eventually(() => expect([focused(), ...selected()]).toEqual(["Two", "Two"]))
      yield* key("ArrowDown")
      yield* Testing.eventually(() => expect(focused()).toBe("Three"))
      expect(selected()).toEqual(["Two"])
    }),
  )
})
