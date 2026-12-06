import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Trap } from "./TrapKit.tsx"

const focused = () =>
  document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent

const tab = (shift = false) =>
  Effect.sync(() => {
    const at = document.activeElement ?? document.body

    return fireEvent.keyDown(at, { key: "Tab", shiftKey: shift })
  })

describe("a focus trap", () => {
  it.live("focuses the first tabbable, and Tab wraps at both ends", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trap({ active: true, content: "fields" }))
      yield* Testing.eventually(() => expect(focused()).toBe("First"))

      expect(yield* tab(true)).toBe(false)
      expect(focused()).toBe("Last")
      expect(yield* tab()).toBe(false)
      expect(focused()).toBe("First")

      yield* Effect.sync(() => screen.getByRole("textbox", { name: "Second" }).focus())
      expect(yield* tab()).toBe(true)
      expect(focused()).toBe("Second")
    }),
  )

  it.live("gives focus to an element marked data-autofocus first", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trap({ active: true, content: "autofocus" }))
      yield* Testing.eventually(() => expect(focused()).toBe("Second"))
    }),
  )

  it.live("falls back to a focusable element, then to itself", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trap({ active: true, content: "disabled" }))
      yield* Testing.eventually(() => expect(focused()).toBe("Only focusable"))
    }),
  )

  it.live("with nothing inside to focus, focuses itself", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trap({ active: true, content: "plain" }))
      yield* Testing.eventually(() => expect(focused()).toBe("Trap"))
      expect(screen.getByLabelText("Trap").tabIndex).toBe(-1)
    }),
  )

  it.live("does nothing while inactive, and takes focus when it turns on", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Trap({ active: false, content: "fields" }))
      yield* Testing.find("button", "Toggle")
      yield* Effect.sleep("20 millis")
      expect(document.activeElement).toBe(document.body)

      yield* Effect.sync(() => screen.getByRole("button", { name: "Last" }).focus())
      expect(yield* tab()).toBe(true)

      yield* Effect.sync(() => screen.getByRole("button", { name: "Toggle" }).focus())
      yield* Testing.click("button", "Toggle")
      yield* Testing.eventually(() => expect(focused()).toBe("First"))
      expect(yield* tab(true)).toBe(false)

      yield* Testing.click("button", "Toggle")
      yield* Testing.eventually(() => {
        const last = screen.getByRole("button", { name: "Last" })

        last.focus()
        expect(fireEvent.keyDown(last, { key: "Tab" })).toBe(true)
      })
    }),
  )
})
