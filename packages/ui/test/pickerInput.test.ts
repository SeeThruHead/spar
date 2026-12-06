import { describe, expect, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { DayInput, MonthInput, YearInput } from "./PickerInputKit.tsx"

const field = () => document.querySelector<HTMLInputElement>('input[name="due"]')?.value

const clearButton = () => screen.getByLabelText("Clear Due")

describe("a picker input", () => {
  it.live("named by its label, shows the day as text, and carries no name of its own", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DayInput({ initial: "2026-11-26", namedBy: "label" }))

      const trigger = yield* Testing.find("button", "Due")

      expect(trigger.id).toBe("due")
      expect(trigger.hasAttribute("aria-label")).toBe(false)
      expect(trigger.textContent).toBe("November 26, 2026")
    }),
  )

  it.live("named by itself, says its label and what it shows", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DayInput({ initial: "2026-11-26" }))

      yield* Testing.find("button", "Due: November 26, 2026")
    }),
  )

  it.live("with no placeholder and nothing picked, shows nothing and is named by its label", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DayInput({ initial: "", placeholder: false }))

      const trigger = yield* Testing.find("button", "Due")

      expect(trigger.textContent).toBe("")
    }),
  )

  it.live("shows its placeholder when empty, and the clear part is hidden", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DayInput({ initial: "" }))

      const trigger = yield* Testing.find("button", "Due: Pick one")

      expect(trigger.textContent).toBe("Pick one")
      expect(clearButton().hidden).toBe(true)
    }),
  )

  it.live("shows the day through the format it is given", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DayInput({ initial: "2026-11-26", format: (day) => `on ${day}` }))

      yield* Testing.find("button", "Due: on 2026-11-26")
    }),
  )

  it.live("clears to empty, hides the clear part and focuses the trigger", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DayInput({ initial: "2026-11-26" }))

      const trigger = yield* Testing.find("button", "Due: November 26, 2026")

      expect(clearButton().hidden).toBe(false)
      expect(clearButton().tabIndex).toBe(-1)
      yield* Testing.click("button", "Clear Due")
      yield* Testing.find("button", "Due: Pick one")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(trigger))
      expect(field()).toBe("")
      expect(clearButton().hidden).toBe(true)
    }),
  )

  it.live("a month input holds YYYY-MM and shows the month and year", () =>
    Effect.gen(function* () {
      yield* Testing.mount(MonthInput({ initial: "2026-11" }))

      yield* Testing.find("button", "Due: November 2026")
      yield* Testing.click("button", "Pick")
      yield* Testing.find("button", "Due: March 2026")
      expect(field()).toBe("2026-03")
    }),
  )

  it.live("a year input holds YYYY and shows it", () =>
    Effect.gen(function* () {
      yield* Testing.mount(YearInput({ initial: "" }))

      yield* Testing.find("button", "Due: Pick one")
      yield* Testing.click("button", "Pick")
      yield* Testing.find("button", "Due: 2031")
      expect(field()).toBe("2031")
    }),
  )

  it.live("a day input asks the day it is given", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DayInput({ initial: "" }))

      yield* Testing.click("button", "Pick")
      yield* Testing.find("button", "Due: March 5, 2026")
      expect(field()).toBe("2026-03-05")
    }),
  )
})
