import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import { View } from "spar"
import * as Testing from "spar/testing"
import { PageView } from "./HeadlessKit.tsx"
import { Lists, OwnLists, ReadOnlyList } from "./ListsKit.tsx"

const key = (node: Element, name: string) =>
  Effect.sync(() => fireEvent.keyDown(node, { key: name }))

const focusedKey = (name: string) =>
  Effect.suspend(() => key(document.activeElement ?? document.body, name))

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const app = (
  which: string,
  refusing: { readonly value: boolean; readonly open: boolean; readonly startsOpen: boolean },
) =>
  Testing.mount(
    Effect.fn("Page")(function* () {
      return { content: yield* View.mount(Lists, { which, refusing }) }
    }, Effect.map(PageView)),
  )

const takes = { value: false, open: false, startsOpen: false }

const keptOpen = { value: false, open: true, startsOpen: true }

const focusIs = (text: string) =>
  Testing.eventually(() => expect(document.activeElement?.textContent).toBe(text))

describe("lists of an app's own elements", () => {
  it.live("a listbox holds what is chosen, and its field posts it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnLists)

      const list = yield* Testing.find("combobox", "List")

      expect(list.textContent).toBe("")
      yield* Testing.click("combobox", "List")
      yield* Testing.click("option", "Mango")
      yield* Testing.gone("listbox")
      yield* Testing.eventually(() => expect(list.textContent).toBe("Mango"))
      expect(document.querySelector('input[type="hidden"]')).toHaveProperty("value", "mango")
    }),
  )

  it.live("a combobox holds what is chosen, and marks only an option that is there", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnLists)

      const combo = yield* Testing.find("combobox", "Combo")

      yield* Testing.fill("combobox", "Combo", "kiwi")
      yield* Effect.sleep("20 millis")
      expect(combo.getAttribute("aria-activedescendant")).toBe(null)
      yield* Testing.fill("combobox", "Combo", "an")
      yield* Testing.find("option", "Banana")
      yield* key(combo, "ArrowDown")
      yield* Testing.eventually(() =>
        expect(combo.getAttribute("aria-activedescendant")).toBe(
          screen.getByRole("option", { name: "Mango" }).id,
        ),
      )
      yield* key(combo, "Enter")
      yield* Testing.gone("listbox")
      expect(combo).toHaveProperty("value", "Mango")
      expect(document.querySelector("[data-field]")).toHaveProperty("value", "mango")
      expect(combo.getAttribute("aria-activedescendant")).toBe(null)
    }),
  )

  it.live("an autocomplete holds what is typed or taken", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnLists)

      const auto = yield* Testing.find("combobox", "Auto")

      yield* Testing.fill("combobox", "Auto", "pa")
      yield* Testing.find("option", "Parma")
      expect(auto.getAttribute("aria-activedescendant")).toBe(null)
      expect(fireEvent.keyDown(auto, { key: "Enter" })).toBe(true)
      yield* Testing.gone("listbox")
      expect(auto).toHaveProperty("value", "pa")
      yield* Testing.fill("combobox", "Auto", "par")
      yield* Testing.click("option", "Parma")
      yield* Testing.gone("listbox")
      expect(auto).toHaveProperty("value", "Parma")
      expect(auto.getAttribute("name")).toBe("auto")
    }),
  )
})

describe("a read-only listbox", () => {
  it.live(
    "keeps its role, name and focus, says it is read-only, and opens and changes for nothing",
    () =>
      Effect.gen(function* () {
        yield* Testing.mount(ReadOnlyList)

        const trigger = yield* Testing.find("combobox", "Fruit")

        expect(trigger.getAttribute("aria-readonly")).toBe("true")
        yield* Effect.sync(() => trigger.focus())
        expect(document.activeElement).toBe(trigger)
        yield* Testing.click("combobox", "Fruit")
        yield* key(trigger, "ArrowDown")
        yield* key(trigger, "ArrowUp")
        yield* key(trigger, "b")
        expect(screen.queryByRole("listbox")).toBeNull()
        expect(trigger.getAttribute("aria-expanded")).toBe("false")
        expect(document.querySelector<HTMLInputElement>('input[name="fruit"]')?.value).toBe("")
      }),
  )
})

describe("lists whose app holds them", () => {
  it.live("a listbox asks to open and to close, and says why", () =>
    Effect.gen(function* () {
      yield* app("listbox", takes)

      const fruit = yield* Testing.find("combobox", "Fruit")

      yield* key(fruit, "ArrowDown")
      yield* focusIs("Apple")
      yield* focusedKey("Escape")
      yield* Testing.gone("listbox")
      yield* Testing.click("combobox", "Fruit")
      yield* focusIs("Apple")
      yield* focusedKey("Tab")
      yield* says("asked", "true key, false escape, true press, false key, ")
    }),
  )

  it.live("a listbox kept open keeps the focus in it, and takes the choice", () =>
    Effect.gen(function* () {
      yield* app("listbox", keptOpen)
      yield* focusIs("Apple")
      yield* focusedKey("m")
      yield* focusIs("Mango")
      yield* focusedKey("Enter")
      yield* says("fruit", "mango")
      yield* says("asked", "false choose, ")
      yield* focusIs("Mango")
    }),
  )

  it.live("a listbox whose choice is refused shows what it had", () =>
    Effect.gen(function* () {
      yield* app("listbox", { ...takes, value: true })

      const fruit = yield* Testing.find("combobox", "Fruit")

      yield* Testing.click("combobox", "Fruit")
      yield* Testing.click("option", "Mango")
      yield* Testing.gone("listbox")
      yield* says("fruit", "apple")
      expect(fruit.textContent).toBe("Apple")
    }),
  )

  it.live("a combobox whose choice is refused goes back to what it had", () =>
    Effect.gen(function* () {
      yield* app("combobox", { ...takes, value: true })

      const fruit = yield* Testing.find("combobox", "Fruit")

      expect(fruit).toHaveProperty("value", "Apple")
      yield* Testing.fill("combobox", "Fruit", "ma")
      yield* Testing.click("option", "Mango")
      yield* Testing.gone("listbox")
      yield* Testing.eventually(() => expect(fruit).toHaveProperty("value", "Apple"))
      yield* says("fruit", "apple")
    }),
  )

  it.live("a combobox asks once for each thing done, and Escape and a press outside differ", () =>
    Effect.gen(function* () {
      yield* app("combobox", takes)

      const fruit = yield* Testing.find("combobox", "Fruit")

      yield* Effect.sync(() => fruit.focus())
      yield* Testing.fill("combobox", "Fruit", "a")
      yield* Testing.find("listbox", "Fruit")
      yield* key(fruit, "Escape")
      yield* Testing.gone("listbox")
      yield* key(fruit, "ArrowDown")
      yield* Testing.find("listbox", "Fruit")
      yield* Effect.sync(() => fireEvent.pointerDown(screen.getByLabelText("asked")))
      yield* Testing.gone("listbox")
      yield* says("asked", "true type, false escape, true key, false outside, ")
    }),
  )

  it.live("a combobox kept open takes a choice and stays", () =>
    Effect.gen(function* () {
      yield* app("combobox", keptOpen)
      yield* Testing.click("option", "Apple")
      yield* says("asked", "false choose, ")

      const fruit = yield* Testing.find("combobox", "Fruit")

      expect(fireEvent.keyDown(fruit, { key: "Escape" })).toBe(false)
      yield* says("asked", "false choose, false escape, ")
      yield* Effect.sync(() => fireEvent.keyDown(document.body, { key: "Escape" }))
      yield* says("asked", "false choose, false escape, false escape, ")
      expect(screen.queryByRole("listbox")).not.toBeNull()
    }),
  )

  it.live("Escape closes one that is open with nothing to show", () =>
    Effect.gen(function* () {
      yield* app("combobox", takes)

      const fruit = yield* Testing.find("combobox", "Fruit")

      yield* Testing.fill("combobox", "Fruit", "kiwi")
      yield* says("asked", "true type, ")
      expect(fireEvent.keyDown(fruit, { key: "Escape" })).toBe(false)
      yield* says("asked", "true type, false escape, ")
    }),
  )

  it.live("an autocomplete kept shut says nothing of a list", () =>
    Effect.gen(function* () {
      yield* app("autocomplete", { ...takes, open: true })

      const city = yield* Testing.find("combobox", "City")

      yield* Testing.fill("combobox", "City", "pa")
      yield* key(city, "ArrowDown")
      yield* says("asked", "true type, true key, ")
      expect(screen.queryByRole("listbox")).toBeNull()
      expect(city.getAttribute("aria-expanded")).toBe("false")
      expect(city.getAttribute("aria-activedescendant")).toBe(null)
      expect(city).toHaveProperty("value", "pa")
    }),
  )
})
