import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Option } from "effect"
import * as Testing from "spar/testing"
import * as Headless from "../src/headless/index.ts"
import { DateInput } from "./DateInputKit.tsx"

const input = () => screen.getByRole<HTMLInputElement>("textbox", { name: "When" })

const type = (text: string) =>
  Effect.sync(() => fireEvent.input(input(), { target: { value: text } }))

const leave = Effect.suspend(() => Effect.sync(() => fireEvent.blur(input())))

const shows = (text: string) => Testing.eventually(() => expect(input().value).toBe(text))

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const clearButton = () => screen.getByLabelText("Clear date")

describe("a date field's long format", () => {
  it("shows a day as Mantine does and reads it back with or without commas", () => {
    const { long } = Headless.DateField

    expect(long.show("2024-03-05", "en-US")).toBe("March 5, 2024")
    expect(long.show("", "en-US")).toBe("")
    expect(long.pattern("en-US")).toBe("November 22, 2033")
    expect(long.parse("march 5 2024", "en-US")).toEqual(Option.some("2024-03-05"))
    expect(long.parse("Mar 5, 2024", "en-US")).toEqual(Option.some("2024-03-05"))
    expect(long.parse("5 mars 2024", "fr-FR")).toEqual(Option.some("2024-03-05"))
    expect(long.parse("  ", "en-US")).toEqual(Option.some(""))
    expect(long.parse("march 2024", "en-US")).toEqual(Option.none())
    expect(long.parse("march 5", "en-US")).toEqual(Option.none())
    expect(long.parse("ma 5 2024", "en-US")).toEqual(Option.none())
    expect(long.parse("smarch 5 2024", "en-US")).toEqual(Option.none())
    expect(long.parse("february 30 2024", "en-US")).toEqual(Option.none())
  })
})

describe("a date field with the new options", () => {
  it.live("reports each time the typed text reads as a day, and rewrites it on leaving", () =>
    Effect.gen(function* () {
      yield* Testing.mount(
        DateInput({ format: Headless.DateField.long, reportAs: "typed", placeholder: "Due" }),
      )

      expect(input().placeholder).toBe("Due")
      expect(input().inputMode).toBe("text")
      yield* type("march")
      yield* type("march 5 2024")
      yield* says("Asked", "2024-03-05")
      yield* shows("march 5 2024")
      yield* leave
      yield* shows("March 5, 2024")
      yield* says("Asked", "2024-03-05")
    }),
  )

  it.live("clears bad text on leaving and reports nothing", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DateInput({ initial: "2026-01-02", onInvalid: "clear" }))

      yield* shows("01/02/2026")
      yield* type("not a day")
      yield* leave
      yield* shows("01/02/2026")
      yield* says("Asked", "")
      expect(input().getAttribute("aria-invalid")).toBe("false")
    }),
  )

  it.live("refuses a day outside its bounds and says the bounds", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DateInput({ bounds: { earliest: "2026-01-01", latest: "2026-12-31" } }))

      yield* type("02/03/2027")
      yield* leave
      yield* Testing.find("alert")
      yield* says("Asked", "")
      expect(screen.getByRole("alert").textContent).toBe("Pick a day from 2026-01-01 to 2026-12-31")
      yield* type("02/03/2026")
      yield* leave
      yield* says("Asked", "2026-02-03")
    }),
  )

  it.live("says an open bound as any day", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DateInput({ bounds: { latest: "2026-12-31" } }))

      yield* type("02/03/2027")
      yield* leave
      yield* Testing.eventually(() =>
        expect(screen.getByRole("alert").textContent).toBe("Pick a day from any day to 2026-12-31"),
      )
    }),
  )

  it.live("says an open latest bound as any day", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DateInput({ bounds: { earliest: "2026-01-01" } }))

      yield* type("02/03/2025")
      yield* leave
      yield* Testing.eventually(() =>
        expect(screen.getByRole("alert").textContent).toBe("Pick a day from 2026-01-01 to any day"),
      )
    }),
  )

  it.live("clears to empty with its clear part, and the part hides when empty", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DateInput({ initial: "2026-01-02" }))

      expect(clearButton().hidden).toBe(false)
      yield* Testing.click("button", "Clear date")
      yield* shows("")
      yield* says("Asked", "")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(input()))
      expect(clearButton().hidden).toBe(true)
    }),
  )
})

describe("a date field with a dropdown", () => {
  it.live("opens on focus, closes on Escape, and a picked day writes and closes", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DateInput({ dropdown: true }))

      expect(input().getAttribute("aria-expanded")).toBe("false")
      yield* Effect.sync(() => fireEvent.focus(input()))
      yield* Testing.find("dialog", "When")
      expect(input().getAttribute("aria-expanded")).toBe("true")
      yield* Effect.sync(() => fireEvent.keyDown(input(), { key: "Escape" }))
      yield* Testing.gone("dialog")
      yield* Effect.sync(() => fireEvent.keyDown(input(), { key: "Escape" }))
      yield* Effect.sync(() => fireEvent.focus(input()))
      yield* type("garbage")
      yield* Testing.click("button", "March 5")
      yield* Testing.gone("dialog")
      yield* shows("03/05/2026")
      yield* says("Asked", "2026-03-05")
      yield* Testing.eventually(() => expect(document.activeElement).toBe(input()))
      yield* Effect.sync(() => fireEvent.focus(input()))
      yield* Testing.find("dialog", "When")
    }),
  )

  it.live("a dropdown its app keeps open stays open after a pick, which still writes the day", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DateInput({ dropdown: "kept open" }))

      yield* Effect.sync(() => fireEvent.focus(input()))
      yield* Testing.click("button", "March 5")
      yield* says("Asked", "2026-03-05")
      yield* Testing.find("dialog", "When")
    }),
  )

  it.live("a field with no dropdown does not open and ignores Escape", () =>
    Effect.gen(function* () {
      yield* Testing.mount(DateInput())

      yield* Effect.sync(() => fireEvent.focus(input()))
      yield* Effect.sync(() => fireEvent.keyDown(input(), { key: "Escape" }))
      expect(input().hasAttribute("aria-expanded")).toBe(false)
      expect(screen.queryByRole("dialog")).toBeNull()
    }),
  )
})
