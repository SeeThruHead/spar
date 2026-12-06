import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen, within } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { flatten, rangeOf, tabStop, visibleOf } from "../src/treeing.ts"
import { food, Trees } from "./TreeKit.tsx"

const tree = (name: string) => within(screen.getByRole("tree", { name }))

const item = (name: string, at = "Food") => tree(at).getByRole("treeitem", { name })

const items = (at = "Food") =>
  tree(at)
    .queryAllByRole("treeitem")
    .map((node) => node.textContent)

const key = (name: string, pressed: string, at = "Food", shiftKey = false) =>
  Effect.sync(() => fireEvent.keyDown(item(name, at), { key: pressed, shiftKey }))

const press = (name: string, at = "Food", shiftKey = false) =>
  Effect.sync(() => fireEvent.click(tree(at).getByText(name), { shiftKey }))

const focused = () => document.activeElement?.textContent

describe("tree data", () => {
  it("flattens in order, shows children of open branches, and finds a tab stop", () => {
    const flat = flatten(food)

    expect(
      flat.map(({ value, level, setSize, posInSet }) => [value, level, setSize, posInSet]),
    ).toEqual([
      ["fruit", 1, 3, 1],
      ["apple", 2, 2, 1],
      ["pear", 2, 2, 2],
      ["roots", 1, 3, 2],
      ["carrot", 2, 1, 1],
      ["grain", 1, 3, 3],
    ])
    expect(visibleOf(flat, ["roots"])).toEqual(["fruit", "roots", "carrot", "grain"])
    expect(rangeOf(["a", "b", "c", "d"], "c", "a")).toEqual(["a", "b", "c"])
    expect(rangeOf(["a", "b"], "z", "b")).toEqual(["b"])
    const shown = visibleOf(flat, [])
    expect([tabStop(flat, shown, "pear"), tabStop(flat, shown, "nothing")]).toEqual([
      "fruit",
      "fruit",
    ])
    expect(tabStop([], [], "")).toBe("")
  })
})

describe("a headless tree", () => {
  it.live("opens and closes branches by press, arrows and Space, and moves along shown nodes", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trees)
      yield* Testing.find("tree", "Food")
      expect(items()).toEqual(["Fruit", "Roots", "Grain"])
      expect(item("Fruit").getAttribute("aria-expanded")).toBe("false")
      expect(item("Grain").hasAttribute("aria-expanded")).toBe(false)
      expect(item("Fruit").tabIndex).toBe(0)

      yield* press("Fruit")
      yield* Testing.eventually(() =>
        expect(items()).toEqual(["Fruit", "Apple", "Pear", "Roots", "Grain"]),
      )
      expect(tree("Food").getAllByRole("group")).toHaveLength(1)
      yield* key("Fruit", "ArrowDown")
      yield* Testing.eventually(() => expect(focused()).toBe("Apple"))
      yield* key("Apple", "ArrowRight")
      yield* key("Apple", "ArrowLeft")
      yield* Testing.eventually(() => expect(focused()).toBe("Fruit"))
      yield* key("Fruit", "ArrowLeft")
      yield* Testing.eventually(() => expect(items()).toEqual(["Fruit", "Roots", "Grain"]))
      yield* key("Fruit", "ArrowLeft")
      yield* key("Fruit", "ArrowRight")
      yield* Testing.eventually(() =>
        expect(item("Fruit").getAttribute("aria-expanded")).toBe("true"),
      )
      yield* key("Fruit", "ArrowRight")
      yield* Testing.eventually(() => expect(focused()).toBe("Apple"))

      yield* key("Apple", "End")
      yield* Testing.eventually(() => expect(focused()).toBe("Grain"))
      yield* key("Grain", "ArrowDown")
      yield* key("Grain", "Home")
      yield* Testing.eventually(() => expect(focused()).toBe("Fruit"))
      yield* key("Fruit", " ")
      yield* Testing.eventually(() => expect(items()).toEqual(["Fruit", "Roots", "Grain"]))
      yield* key("Grain", " ")
      yield* key("Grain", "x")

      yield* press("Grain")
      yield* Testing.eventually(() =>
        expect(item("Grain").getAttribute("aria-selected")).toBe("true"),
      )
      yield* press("Roots")
      yield* Testing.eventually(() =>
        expect(item("Roots").getAttribute("aria-selected")).toBe("true"),
      )
      expect(item("Grain").getAttribute("aria-selected")).toBe("false")
      expect(screen.getAllByRole("tree")[0]?.getAttribute("aria-multiselectable")).toBe("false")
    }),
  )

  it.live("hands open branches and a multiple selection to its owner, with ranges on Shift", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trees)
      yield* Testing.find("tree", "Pantry")

      yield* key("Fruit", " ", "Pantry")
      yield* key("Fruit", "ArrowRight", "Pantry")
      yield* Testing.eventually(() => expect(items("Pantry")).toHaveLength(5))

      yield* key("Fruit", "ArrowDown", "Pantry", true)
      yield* Testing.eventually(() => expect(shown()).toBe("fruit apple"))
      yield* press("Fruit", "Pantry")
      yield* Testing.eventually(() => expect(shown()).toBe("apple"))
      expect(items("Pantry")).toHaveLength(5)
      yield* press("Grain", "Pantry", true)
      yield* Testing.eventually(() => expect(shown()).toBe("fruit apple pear roots grain"))
      yield* press("Pear", "Pantry")
      yield* Testing.eventually(() => expect(shown()).toBe("fruit apple roots grain"))
      yield* press("Pear", "Pantry")
      yield* Testing.eventually(() => expect(shown()).toBe("fruit apple roots grain pear"))
      expect(screen.getAllByRole("tree")[1]?.getAttribute("aria-multiselectable")).toBe("true")

      yield* press("Salt", "Shelf")
      yield* press("Oil", "Shelf", true)
      yield* key("Oil", "ArrowUp", "Shelf", true)
      yield* Testing.eventually(() => expect(document.activeElement?.textContent).toBe("Salt"))
      expect(item("Salt", "Shelf").getAttribute("aria-selected")).toBe("false")
      expect(item("Oil", "Shelf").getAttribute("aria-selected")).toBe("false")
    }),
  )
})

const shown = () => screen.getByLabelText("Picked").textContent
