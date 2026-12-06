import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen, within } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { LockedTimes } from "./LockedTimeKit.tsx"

const field = (name: string) => screen.getByRole("spinbutton", { name })

const time = () => screen.getByLabelText("Time").textContent

describe("a disabled or read-only time field", () => {
  it.live("names its clear button as told and changes nothing on keys, picks or clear", () =>
    Effect.gen(function* () {
      yield* Testing.mount(LockedTimes)
      yield* Testing.eventually(() => expect(time()).toBe("08:30:00"))

      expect(field("Shut hours").tabIndex).toBe(-1)
      expect(field("Shut hours").getAttribute("aria-disabled")).toBe("true")
      expect(field("Fixed hours").tabIndex).toBe(0)
      expect(field("Fixed hours").getAttribute("aria-readonly")).toBe("true")
      expect(screen.getByRole("button", { name: "Clear shut" })).toHaveProperty("disabled", true)
      expect(screen.getByRole("button", { name: "Clear" })).toHaveProperty("disabled", true)

      yield* Effect.sync(() => {
        fireEvent.keyDown(field("Fixed hours"), { key: "ArrowUp" })
        fireEvent.keyDown(field("Shut minutes"), { key: "5" })
        fireEvent.blur(field("Fixed minutes"))
        fireEvent.click(screen.getByRole("button", { name: "Clear" }))
        const hours = within(screen.getByRole("group", { name: "Fixed" })).getByRole("listbox", {
          name: "Fixed hours",
        })
        fireEvent.click(within(hours).getByRole("option", { name: "11" }))
      })
      yield* Effect.sleep("20 millis")
      expect(time()).toBe("08:30:00")
      expect(field("Fixed hours").getAttribute("aria-valuetext")).toBe("08")
    }),
  )
})
