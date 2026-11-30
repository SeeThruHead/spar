import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen, within } from "@testing-library/dom"
import { Effect } from "effect"
import { View } from "spar"
import * as Testing from "spar/testing"
import { OwnCalendar, OwnDates, RefusedDates } from "./DatesKit.tsx"
import { PageView } from "./HeadlessKit.tsx"

const key = (name: string) =>
  Effect.suspend(() =>
    Effect.sync(() => fireEvent.keyDown(document.activeElement ?? document.body, { key: name })),
  )

const says = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label).textContent).toBe(text))

const app = (refusing: { readonly refusesOpen: boolean; readonly refusesValue: boolean }) =>
  Testing.mount(
    Effect.fn("Page")(function* () {
      return { content: yield* View.mount(RefusedDates, refusing) }
    }, Effect.map(PageView)),
  )

const born = () => screen.getByLabelText("Born")

const shownAs = (label: string, text: string) =>
  Testing.eventually(() => expect(screen.getByLabelText(label)).toHaveProperty("value", text))

const inDialog = (name: string) =>
  Effect.map(Testing.find("dialog"), (dialog) => within(dialog).getByRole("button", { name }))

describe("dates on an app's own elements", () => {
  it.live("a calendar holds the day, and steps by key and by month", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnCalendar)

      const back = yield* Testing.find("button", "Previous month")
      const title = screen.getByRole("heading").textContent

      expect(back.getAttribute("type")).toBe("button")
      yield* Testing.click("button", "Previous month")
      yield* Testing.eventually(() =>
        expect(screen.getByRole("heading").textContent).not.toBe(title),
      )
      yield* Testing.click("button", "Next month")
      yield* Testing.eventually(() => expect(screen.getByRole("heading").textContent).toBe(title))
      expect(screen.getAllByRole("gridcell").length).toBe(42)

      const days = screen.getAllByRole("gridcell").map((cell) => cell.firstElementChild)
      const stops = days.filter((day) => day?.getAttribute("tabindex") === "0")

      expect(stops.length).toBe(1)
      expect(stops[0]?.hasAttribute("data-outside")).toBe(false)
      expect(days.filter((day) => day?.hasAttribute("data-outside")).length).toBeGreaterThan(10)
      expect(days.at(-1)?.hasAttribute("data-outside")).toBe(true)
      yield* Effect.sync(() => fireEvent.click(stops[0] ?? document.body))
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("picked").textContent).toMatch(/^\d{4}-\d\d-\d\d$/),
      )
      yield* Testing.eventually(() =>
        expect(
          screen
            .getAllByRole("gridcell")
            .filter((cell) => cell.getAttribute("aria-selected") === "true").length,
        ).toBe(1),
      )
    }),
  )

  it.live("a picker opens its own panel, takes a day and closes, and a field reads one", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnDates)
      yield* Testing.click("button", "Due: Pick a date")

      const dialog = yield* Testing.find("dialog", "Due")

      yield* Effect.sync(() =>
        fireEvent.click(dialog.querySelector('[tabindex="0"]') ?? document.body),
      )
      yield* Testing.gone("dialog")
      expect(document.querySelector('[name="due"]')).not.toHaveProperty("value", "")
      yield* Effect.sync(() => fireEvent.input(born(), { target: { value: "3/2/2026" } }))
      yield* Effect.sync(() => fireEvent.blur(born()))
      yield* shownAs("Born", "03/02/2026")
      expect(document.querySelector('[type="hidden"][name="born"]')).toHaveProperty(
        "value",
        "2026-02-03",
      )
    }),
  )
})

describe("dates whose app refuses", () => {
  it.live("a picked day, range and typed date go back to what they were", () =>
    Effect.gen(function* () {
      yield* app({ refusesOpen: false, refusesValue: true })
      yield* Testing.click("button", "Due: Tuesday, February 3, 2026")

      const tenth = yield* inDialog("Tuesday, February 10, 2026")

      yield* Effect.sync(() => fireEvent.click(tenth))
      yield* Testing.gone("dialog")
      yield* Testing.find("button", "Due: Tuesday, February 3, 2026")
      yield* Effect.sync(() => fireEvent.input(born(), { target: { value: "9/9/2026" } }))
      yield* shownAs("Born", "9/9/2026")
      yield* Effect.sync(() => fireEvent.blur(born()))
      yield* shownAs("Born", "03/02/2026")
      yield* Testing.click(
        "button",
        "Away: Tuesday, February 3, 2026 to Thursday, February 5, 2026",
      )

      const from = yield* inDialog("Monday, February 9, 2026")
      const to = yield* inDialog("Wednesday, February 11, 2026")

      yield* Effect.sync(() => fireEvent.click(from))
      yield* Effect.sync(() => fireEvent.click(to))
      yield* Testing.gone("dialog")
      yield* Testing.find("button", "Away: Tuesday, February 3, 2026 to Thursday, February 5, 2026")
    }),
  )

  it.live("a picker kept open keeps the focus in it, and takes the day", () =>
    Effect.gen(function* () {
      yield* app({ refusesOpen: true, refusesValue: false })
      yield* Testing.click("button", "Due: Tuesday, February 3, 2026")

      const tenth = yield* inDialog("Tuesday, February 10, 2026")

      yield* Testing.eventually(() =>
        expect(document.activeElement?.getAttribute("aria-label")).toBe(
          "Tuesday, February 3, 2026",
        ),
      )
      yield* Effect.sync(() => tenth.focus())
      yield* Effect.sync(() => fireEvent.click(tenth))
      yield* says("asked", "true press, false choose, ")
      yield* Testing.find("button", "Due: Tuesday, February 10, 2026")
      yield* key("Escape")
      yield* says("asked", "true press, false choose, false escape, ")
      expect(document.activeElement).toBe(tenth)
    }),
  )
})
