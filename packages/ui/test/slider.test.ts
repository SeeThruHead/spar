import { describe, expect, it, vi } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import * as Testing from "spar/testing"
import { fractionOf, placed, snapped } from "../src/headless/sliding.ts"
import { Lent, Own } from "./SliderKit.tsx"

const key = (name: string, pressed: string) =>
  Effect.sync(() => fireEvent.keyDown(screen.getByRole("slider", { name }), { key: pressed }))

const shown = (label: string) => screen.getByLabelText(label).textContent

const values = () => shown("Values")

const sized = () => {
  vi.spyOn(screen.getByLabelText("Track"), "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 200, 200),
  )
}

const point = (kind: "pointerDown" | "pointerMove" | "pointerUp", clientX: number, clientY = 0) =>
  Effect.sync(() => fireEvent[kind](screen.getByLabelText("Track"), { clientX, clientY }))

describe("placing a thumb", () => {
  const bounds = { min: 0, max: 100, step: 5 }
  const Steps = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 20 }))

  it.prop(
    "keeps both thumbs inside the bounds and apart, and only a push moves the other",
    [Steps, Steps, Steps, Steps, Schema.Literals([0, 1]), Schema.Boolean],
    ([gapSteps, lowSteps, spareSteps, nextSteps, index, push]) => {
      const minRange = Math.min(gapSteps, 10) * 5
      const lower = Math.min(lowSteps * 5, 100 - minRange)
      const upper = Math.min(lower + minRange + spareSteps * 5, 100)
      const [low = -1, high = -1] = placed([lower, upper], index, nextSteps * 5, bounds, {
        minRange,
        push,
      })
      const other = index === 0 ? [upper, high] : [lower, low]

      expect(low).toBeGreaterThanOrEqual(0)
      expect(high).toBeLessThanOrEqual(100)
      expect(high - low).toBeGreaterThanOrEqual(minRange)
      expect(push || other[0] === other[1]).toBe(true)
    },
  )

  it.prop(
    "snaps any number onto a step inside the bounds",
    [Schema.Finite.check(Schema.isBetween({ minimum: -1000, maximum: 1000 }))],
    ([value]) => {
      const at = snapped(value / 7, { min: 0.5, max: 2, step: 0.1 })

      expect(at).toBeGreaterThanOrEqual(0.5)
      expect(at).toBeLessThanOrEqual(2)
      expect(Number.isInteger(Math.round((at - 0.5) * 10 * 1e9) / 1e9)).toBe(true)
    },
  )
})

describe("a headless slider", () => {
  it.live("steps by its keys, snaps to the step and stays inside its bounds", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Own({ initial: [20], labels: ["Volume"] }))

      const thumb = yield* Testing.find("slider", "Volume")

      expect([
        thumb.getAttribute("aria-valuemin"),
        thumb.getAttribute("aria-valuemax"),
        thumb.getAttribute("aria-valuenow"),
        thumb.getAttribute("aria-orientation"),
        thumb.getAttribute("tabindex"),
      ]).toEqual(["0", "100", "20", "horizontal", "0"])
      expect(shown("Fractions")).toBe("0.2 0.2")

      yield* key("Volume", "ArrowRight")
      yield* Testing.eventually(() => expect(values()).toBe("25"))
      yield* key("Volume", "ArrowDown")
      yield* key("Volume", "ArrowDown")
      yield* Testing.eventually(() => expect(values()).toBe("15"))
      yield* key("Volume", "ArrowUp")
      yield* key("Volume", "PageUp")
      yield* Testing.eventually(() => expect(values()).toBe("70"))
      yield* key("Volume", "PageDown")
      yield* key("Volume", "ArrowLeft")
      yield* Testing.eventually(() => expect(values()).toBe("15"))
      yield* key("Volume", "End")
      yield* Testing.eventually(() => expect(values()).toBe("100"))
      expect(fireEvent.keyDown(thumb, { key: "ArrowRight" })).toBe(false)
      expect(values()).toBe("100")
      yield* key("Volume", "Home")
      yield* Testing.eventually(() => expect(thumb.getAttribute("aria-valuenow")).toBe("0"))
      expect(fireEvent.keyDown(thumb, { key: "a" })).toBe(true)
    }),
  )

  it.live("moves the nearest thumb to a press on the track and drags it until let go", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Own({ initial: [20, 60], labels: ["From", "To"] }))
      yield* Testing.find("slider", "To")
      sized()

      yield* point("pointerMove", 10)
      expect(values()).toBe("20 60")
      yield* point("pointerDown", 150)
      yield* Testing.eventually(() => expect(values()).toBe("20 75"))
      expect(screen.getByRole("slider", { name: "To" }).hasAttribute("data-dragging")).toBe(true)
      yield* point("pointerMove", 181)
      yield* Testing.eventually(() => expect(values()).toBe("20 90"))
      yield* point("pointerMove", 500)
      yield* Testing.eventually(() => expect(values()).toBe("20 100"))
      expect(shown("Fractions")).toBe("0.2 1")
      yield* point("pointerUp", 500)
      yield* Testing.eventually(() =>
        expect(screen.getByRole("slider", { name: "To" }).hasAttribute("data-dragging")).toBe(
          false,
        ),
      )
      yield* point("pointerMove", 0)
      expect(values()).toBe("20 100")

      yield* point("pointerDown", -40)
      yield* Testing.eventually(() => expect(values()).toBe("0 100"))
      yield* Effect.sync(() => fireEvent.pointerCancel(screen.getByLabelText("Track")))
    }),
  )

  it.live("keeps two thumbs apart, pushing the other along or stopping short", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Own({ initial: [20, 40], labels: ["From", "To"], minRange: 10 }))
      yield* Testing.find("slider", "From")

      yield* key("From", "PageUp")
      yield* Testing.eventually(() => expect(values()).toBe("70 80"))
      yield* key("From", "End")
      yield* Testing.eventually(() => expect(values()).toBe("90 100"))
      yield* key("To", "Home")
      yield* Testing.eventually(() => expect(values()).toBe("0 10"))
    }),
  )

  it.live("stops a thumb short of the gap when it must not push", () =>
    Effect.gen(function* () {
      yield* Testing.mount(
        Own({ initial: [20, 40], labels: ["From", "To"], minRange: 10, pushOnOverlap: false }),
      )
      yield* Testing.find("slider", "From")

      yield* key("From", "End")
      yield* Testing.eventually(() => expect(values()).toBe("30 40"))
      yield* key("From", "ArrowRight")
      yield* key("To", "Home")
      yield* Testing.eventually(() => expect(values()).toBe("30 40"))
      yield* key("To", "ArrowRight")
      yield* Testing.eventually(() => expect(values()).toBe("30 45"))
    }),
  )

  it.live("reads a vertical press from the bottom and ignores everything when disabled", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Own({ initial: [50], labels: ["Level"], orientation: "vertical" }))
      yield* Testing.find("slider", "Level")
      sized()

      yield* point("pointerDown", 0, 150)
      yield* Testing.eventually(() => expect(values()).toBe("25"))
      expect(screen.getByLabelText("Track").getAttribute("data-orientation")).toBe("vertical")
    }),
  )

  it.live("does nothing while disabled", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Own({ initial: [50], labels: ["Off"], disabled: true }))

      const thumb = yield* Testing.find("slider", "Off")

      expect([thumb.getAttribute("aria-disabled"), thumb.getAttribute("tabindex")]).toEqual([
        "true",
        "-1",
      ])
      expect(fireEvent.keyDown(thumb, { key: "ArrowRight" })).toBe(true)
      yield* point("pointerDown", 150)
      expect(values()).toBe("50")
      expect(screen.getByLabelText("Track").getAttribute("aria-disabled")).toBe("true")
    }),
  )

  it.live("reads a thumb past its values at the minimum, with no name if none is given", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Own({ initial: [50], labels: ["Only"], thumbs: 2 }))
      yield* Testing.find("slider", "Only")

      const extra = screen.getAllByRole("slider")[1]

      expect([extra?.getAttribute("aria-label"), extra?.getAttribute("aria-valuenow")]).toEqual([
        null,
        "0",
      ])
      expect(shown("Fractions")).toBe("0.5 0")
      expect(fractionOf(5, { min: 5, max: 5, step: 1 })).toBe(0)
    }),
  )

  it.live("asks its owner, with the reason, when the value is lent", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Lent)
      yield* Testing.find("slider", "Lent")

      yield* key("Lent", "ArrowRight")
      yield* Testing.eventually(() => expect(shown("Asked")).toBe("35 key"))
      expect(screen.getByRole("slider", { name: "Lent" }).getAttribute("aria-valuenow")).toBe("30")
    }),
  )

  it.live("follows bounds that change, showing a value past them at the edge", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Lent)

      const thumb = yield* Testing.find("slider", "Lent")

      expect(shown("Fraction")).toBe("0.3")
      yield* Testing.click("button", "Narrow")
      yield* Testing.eventually(() =>
        expect(
          ["aria-valuemin", "aria-valuemax", "aria-valuenow"].map((name) =>
            thumb.getAttribute(name),
          ),
        ).toEqual(["0", "20", "20"]),
      )
      expect(shown("Fraction")).toBe("1")

      yield* key("Lent", "ArrowLeft")
      yield* Testing.eventually(() => expect(shown("Asked")).toBe("18 key"))
    }),
  )
})
