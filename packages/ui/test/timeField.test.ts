import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen, within } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { choicesOf, clampedTime, partsOf, stepped, typedDigit, valueOf } from "../src/timing.ts"
import { Times } from "./TimeKit.tsx"

const spin = (name: string) => screen.getByRole("spinbutton", { name })

const press = (name: string, ...keys: ReadonlyArray<string>) =>
  Effect.forEach(keys, (key) => Effect.sync(() => fireEvent.keyDown(spin(name), { key })), {
    discard: true,
  })

const texts = () =>
  ["Hours", "Minutes", "Seconds", "AM/PM"].map((name) => spin(name).textContent).join(" ")

const time = () => screen.getByLabelText("Time").textContent

describe("time parts", () => {
  it("read and write a time in 12 and 24 hours", () => {
    expect(partsOf("00:05:09", "12h")).toEqual({ hours: 12, minutes: 5, seconds: 9, period: "AM" })
    expect(partsOf("13:30", "12h")).toEqual({ hours: 1, minutes: 30, seconds: 0, period: "PM" })
    expect(partsOf("13:30", "24h").period).toBeNull()
    expect(partsOf("1:30", "24h").hours).toBeNull()
    const shape = { format: "12h", withSeconds: false } as const
    expect(valueOf({ hours: 12, minutes: 0, seconds: null, period: "AM" }, shape)).toBe("00:00:00")
    expect(valueOf({ hours: 12, minutes: 0, seconds: null, period: "PM" }, shape)).toBe("12:00:00")
    expect(valueOf({ hours: 12, minutes: 0, seconds: null, period: null }, shape)).toBe("")
    expect(valueOf({ hours: null, minutes: 0, seconds: 0, period: "AM" }, shape)).toBe("")
  })

  it("fill on typed digits, step with a wrap, and keep to the bounds", () => {
    const hours = { low: 0, high: 23 }
    expect(typedDigit(null, 1, hours)).toEqual({ value: 1, digit: 1 })
    expect(typedDigit(1, 4, hours)).toEqual({ value: 14, digit: null })
    expect(typedDigit(null, 3, hours)).toEqual({ value: 3, digit: null })
    expect(typedDigit(2, 7, hours)).toEqual({ value: 7, digit: null })
    expect(typedDigit(null, 0, { low: 1, high: 12 })).toEqual({ value: null, digit: 0 })
    expect(
      [stepped(23, 1, hours), stepped(0, -1, hours), stepped(null, -1, hours)].concat(
        stepped(null, 1, hours),
      ),
    ).toEqual([0, 23, 23, 0])
    expect(stepped(50, 15, { low: 0, high: 59 })).toBe(5)
    expect(choicesOf({ low: 0, high: 59 }, 15)).toEqual([0, 15, 30, 45])
    const bounds = { min: "09:00", max: "17:30" }
    expect(["08:59", "18:00", "12:00", ""].map((value) => clampedTime(value, bounds))).toEqual([
      "09:00",
      "17:30",
      "12:00",
      "",
    ])
  })
})

describe("a time field", () => {
  it.live("fills field by field, asks once every field is set, and empties on Backspace", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Times)
      yield* Testing.find("group", "Start")
      expect(texts()).toBe("-- -- -- --")
      expect(spin("Hours").getAttribute("aria-valuemin")).toBe("1")

      yield* press("Hours", "1")
      yield* Testing.eventually(() => expect(spin("Hours").textContent).toBe("01"))
      yield* press("Hours", "0")
      yield* press("Minutes", "7")
      yield* press("Seconds", "4", "5")
      yield* Testing.eventually(() => expect(texts()).toBe("10 07 45 --"))
      expect(time()).toBe("")

      yield* press("AM/PM", "p")
      yield* Testing.eventually(() => expect(time()).toBe("22:07:45"))
      expect(spin("Hours").getAttribute("aria-valuenow")).toBe("10")
      expect(spin("AM/PM").getAttribute("aria-valuetext")).toBe("PM")

      yield* press("Minutes", "ArrowUp")
      yield* Testing.eventually(() => expect(time()).toBe("22:22:45"))
      yield* press("AM/PM", "ArrowDown", "x")
      yield* Testing.eventually(() => expect(time()).toBe("10:22:45"))

      yield* press("Seconds", "Backspace")
      yield* Testing.eventually(() => expect([texts(), time()]).toEqual(["10 22 -- AM", ""]))
      yield* press("Seconds", "ArrowDown")
      yield* Testing.eventually(() => expect(time()).toBe("10:22:59"))
      yield* press("AM/PM", "Delete")
      yield* Testing.eventually(() => expect(time()).toBe(""))
      yield* press("AM/PM", "A", "Tab")
      yield* Testing.eventually(() => expect(time()).toBe("10:22:59"))
      yield* press("AM/PM", "ArrowUp")
      yield* press("Hours", "x")
      yield* Testing.eventually(() =>
        expect([time(), texts()]).toEqual(["22:22:59", "10 22 59 PM"]),
      )
    }),
  )

  it.live("follows its owner, keeps to its bounds on blur, picks from lists and clears", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Times)
      yield* Testing.click("button", "Evening")
      yield* Testing.eventually(() => expect(texts()).toBe("09 05 09 PM"))

      fireEvent.blur(spin("Minutes"))
      yield* Testing.eventually(() => expect(time()).toBe("17:30:00"))

      yield* Testing.click("option", "AM")
      yield* Testing.eventually(() => expect(time()).toBe("05:30:00"))
      fireEvent.blur(spin("Hours"))
      yield* Testing.eventually(() => expect(time()).toBe("09:00:00"))
      expect(
        within(screen.getByRole("listbox", { name: "Hours" }))
          .getByRole("option", { name: "09" })
          .getAttribute("aria-selected"),
      ).toBe("true")
      expect(screen.getAllByRole("listbox", { name: "Minutes" })[0]?.children).toHaveLength(4)

      fireEvent.click(
        within(screen.getByRole("listbox", { name: "Minutes" })).getByRole("option", {
          name: "45",
        }),
      )
      yield* Testing.eventually(() => expect(time()).toBe("09:45:00"))
      yield* Testing.click("button", "Clear time")
      yield* Testing.eventually(() => expect([time(), texts()]).toEqual(["", "-- -- -- --"]))
      fireEvent.blur(spin("Hours"))
      expect(time()).toBe("")
    }),
  )

  it.live("holds its own value in 24 hours without seconds", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Times)
      yield* Testing.find("spinbutton", "End hours")
      yield* Effect.sync(() => fireEvent.keyDown(spin("End hours"), { key: "2" }))
      yield* Effect.sync(() => fireEvent.keyDown(spin("End hours"), { key: "3" }))
      yield* Effect.sync(() => fireEvent.keyDown(spin("End minutes"), { key: "9" }))
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Ended").textContent).toBe("23:09:00"),
      )
      expect(document.activeElement).toBe(spin("End minutes"))
    }),
  )
})
