import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { OneAtATime, Plans, Several } from "./ChoicesKit.tsx"

const picked = (): ReadonlyArray<string> =>
  screen
    .getAllByRole("radio")
    .filter((radio) => radio instanceof HTMLInputElement && radio.checked)
    .map((radio) => radio.getAttribute("value") ?? "")

const open = (): ReadonlyArray<string | null> =>
  screen.queryAllByRole("region").map((region) => region.textContent)

const pressed = (name: string, key: string) =>
  Effect.map(Testing.find("button", name), (header) => {
    header.focus()

    return fireEvent.keyDown(header, { key })
  })

const focused = () => document.activeElement?.textContent

describe("a radio group", () => {
  it.live("is one named group whose radios share the field's name", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Plans)

      const group = yield* Testing.find("radiogroup", "Plan")
      const names = screen.getAllByRole("radio").map((radio) => radio.getAttribute("name"))

      expect(group.getAttribute("aria-invalid")).toBe("false")
      expect(names).toEqual(["plan", "plan"])
      expect(picked()).toEqual([])
    }).pipe(Effect.scoped),
  )

  it.live("says what is wrong when it is left, or submitted, with nothing picked", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Plans)

      const group = yield* Testing.find("radiogroup", "Plan")

      yield* Effect.flatMap(Testing.find("radio", "Free"), (radio) =>
        Effect.sync(() => fireEvent.blur(radio)),
      )
      yield* Testing.findText("Pick a plan")
      yield* Testing.eventually(() => expect(group.getAttribute("aria-invalid")).toBe("true"))
      yield* Testing.click("button", "Save")
      expect(screen.getByLabelText("Saved").textContent).toBe("nothing")
    }).pipe(Effect.scoped),
  )

  it.live("picks one at a time, submits it, and goes back when the form is reset", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Plans)
      yield* Testing.click("radio", "Free")
      yield* Testing.eventually(() => expect(picked()).toEqual(["free"]))
      yield* Testing.click("radio", "Team")
      yield* Testing.eventually(() => expect(picked()).toEqual(["team"]))
      yield* Testing.click("button", "Save")
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Saved").textContent).toBe("team"),
      )
      yield* Testing.click("button", "Start over")
      yield* Testing.eventually(() => expect(picked()).toEqual([]))
    }).pipe(Effect.scoped),
  )
})

describe("an accordion", () => {
  it.live("starts closed, opens one section at a time and closes it again", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OneAtATime)
      yield* Testing.find("button", "First")
      expect(open()).toEqual([])
      yield* Testing.click("button", "First")
      yield* Testing.eventually(() => expect(open()).toEqual(["The first"]))
      yield* Testing.click("button", "Third")
      yield* Testing.eventually(() => expect(open()).toEqual(["The third"]))
      expect(
        screen.getAllByRole("button").map((header) => header.getAttribute("aria-expanded")),
      ).toEqual(["false", "false", "true"])
      yield* Testing.click("button", "Third")
      yield* Testing.eventually(() => expect(open()).toEqual([]))
    }).pipe(Effect.scoped),
  )

  it.live("keeps several open when told to", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Several)
      yield* Testing.click("button", "First")
      yield* Testing.click("button", "Second")
      yield* Testing.eventually(() => expect(open()).toEqual(["The first", "The second"]))
      yield* Testing.click("button", "First")
      yield* Testing.eventually(() => expect(open()).toEqual(["The second"]))
    }).pipe(Effect.scoped),
  )

  it.live("names each section after its header, and moves along the headers by key", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OneAtATime)
      yield* Testing.click("button", "Second")
      yield* Testing.find("region", "Second")
      expect(yield* pressed("First", "ArrowUp")).toBe(false)
      yield* Testing.eventually(() => expect(focused()).toBe("Third"))
      yield* pressed("Third", "ArrowDown")
      yield* Testing.eventually(() => expect(focused()).toBe("First"))
      yield* pressed("First", "End")
      yield* Testing.eventually(() => expect(focused()).toBe("Third"))
      yield* pressed("Third", "Home")
      yield* Testing.eventually(() => expect(focused()).toBe("First"))
      expect(yield* pressed("First", "ArrowRight")).toBe(true)
      expect(yield* pressed("First", "a")).toBe(true)
      expect(focused()).toBe("First")
    }).pipe(Effect.scoped),
  )
})
