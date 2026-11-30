import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen, within } from "@testing-library/dom"
import { Effect, Option } from "effect"
import { View } from "spar"
import * as Testing from "spar/testing"
import { PageView } from "./HeadlessKit.tsx"
import { Choosing, Twins, Uncontrolled } from "./ChoosingKit.tsx"

const drawn = (label: string) =>
  [...screen.getByLabelText(label).querySelectorAll("*")].map((node) => [
    node.localName,
    Object.fromEntries(
      [...node.attributes]
        .filter(({ name }) => name !== "class")
        .map(({ name, value }) => [name, value]),
    ),
    node.children.length === 0 ? node.textContent : "",
    Reflect.get(node, "checked"),
  ])

const twinsAgree = Testing.eventually(() => expect(drawn("own")).toEqual(drawn("styled")))

const nodeOf = (selector: string) =>
  Option.getOrElse(Option.fromNullishOr(document.querySelector(selector)), () => document.body)

const inStyled = (role: string, name: string) =>
  within(screen.getByLabelText("styled")).getByRole(role, { name })

describe("the kit's plain views and their parts", () => {
  it.live("draw the same, as they start and as they change", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Twins)
      yield* Testing.findText("Plan").pipe(Effect.ignore)
      yield* twinsAgree
      expect(drawn("own").length).toBeGreaterThan(6)
      yield* Effect.sync(() => inStyled("button", "Bold").click())
      yield* Testing.eventually(() =>
        expect(inStyled("button", "Bold").getAttribute("aria-pressed")).toBe("true"),
      )
      yield* twinsAgree
      yield* Effect.sync(() => fireEvent.blur(nodeOf("input[value=free]")))
      yield* Testing.eventually(() =>
        expect(nodeOf("[role=radiogroup]").getAttribute("aria-invalid")).toBe("true"),
      )
      yield* twinsAgree
    }),
  )
})

const askedIs = (text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText("asked").textContent).toBe(text))

const app = (allowed: boolean) =>
  Testing.mount(
    Effect.fn("Page")(function* () {
      return { content: yield* View.mount(Choosing, { allowed }) }
    }, Effect.map(PageView)),
  )

const key = (node: Element, name: string) =>
  Effect.sync(() => fireEvent.keyDown(node, { key: name }))

const attribute = (node: Element, name: string, value: string) =>
  Testing.eventually(() => expect(node.getAttribute(name)).toBe(value))

const everything = Effect.gen(function* () {
  const one = yield* Testing.find("tab", "One")
  const docs = yield* Testing.find("button", "Docs")

  yield* Effect.sync(() => one.focus())
  yield* key(one, "ArrowRight")
  yield* Testing.click("button", "Two")
  yield* Testing.click("button", "Show more")
  yield* Effect.sync(() => docs.focus())
  yield* key(docs, "Escape")
  yield* Testing.click("button", "Name")

  return { one, docs }
})

const asks =
  '"two" key, ["two"] press, false press, "" escape, {"column":"name","isDown":false} press, '

describe("components whose app holds what is chosen", () => {
  it.live("change as their app says, and say why they ask", () =>
    Effect.gen(function* () {
      yield* app(true)

      const { one, docs } = yield* everything

      yield* askedIs(asks)
      yield* attribute(one, "aria-selected", "false")
      expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe(
        "ascending",
      )
      expect(screen.getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["Ada", "Ben"])
      yield* attribute(docs, "aria-expanded", "false")
      expect(document.activeElement).toBe(docs)
    }),
  )

  it.live("stay as they are when their app refuses, and so does the focus", () =>
    Effect.gen(function* () {
      yield* app(false)

      const one = yield* Testing.find("tab", "One")

      yield* Effect.sync(() => one.focus())
      yield* key(one, "ArrowRight")
      yield* askedIs('"two" key, ')
      expect(document.activeElement).toBe(one)
      yield* attribute(one, "aria-selected", "true")

      const guides = yield* Testing.find("link", "Guides")

      yield* Effect.sync(() => guides.focus())
      yield* key(guides, "Escape")
      yield* askedIs('"two" key, "" escape, ')
      expect(document.activeElement).toBe(guides)
    }),
  )

  it.live("refuse everything they ask for, and nothing on the page moves", () =>
    Effect.gen(function* () {
      yield* app(false)

      const { docs } = yield* everything

      yield* askedIs(asks)
      yield* attribute(docs, "aria-expanded", "true")
      expect(screen.getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["Ben", "Ada"])
      expect((yield* Testing.find("button", "Show more")).getAttribute("aria-expanded")).toBe(
        "true",
      )
      expect((yield* Testing.find("button", "Two")).getAttribute("aria-expanded")).toBe("false")
    }),
  )

  it.live("a navigation menu asks to close for a press elsewhere only while it is open", () =>
    Effect.gen(function* () {
      yield* app(true)

      const docs = yield* Testing.find("button", "Docs")

      yield* Effect.sync(() => fireEvent.pointerDown(document.body))
      yield* askedIs('"" outside, ')
      yield* attribute(docs, "aria-expanded", "false")
      yield* Effect.sync(() => fireEvent.pointerDown(document.body))
      yield* Effect.sleep("20 millis")
      yield* askedIs('"" outside, ')
      yield* key(docs, "ArrowDown")
      yield* attribute(docs, "aria-expanded", "true")
      yield* Testing.click("link", "Guides")
      yield* askedIs('"" outside, "docs" key, "" choose, ')
    }),
  )
})

describe("groups that hold what is chosen themselves", () => {
  it.live("start with nothing, and keep what is pressed", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Uncontrolled)

      const free = yield* Testing.find("button", "Free")

      yield* attribute(free, "aria-pressed", "false")
      yield* Testing.click("button", "Free")
      yield* attribute(free, "aria-pressed", "true")
      yield* Testing.click("checkbox", "Team")

      const all = yield* Testing.find("checkbox", "All")

      yield* Testing.eventually(() => expect(Reflect.get(all, "indeterminate")).toBe(true))
      yield* Testing.click("checkbox", "All")
      yield* Testing.eventually(() => expect(Reflect.get(all, "checked")).toBe(true))
    }),
  )
})
