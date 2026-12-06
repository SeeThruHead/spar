import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Option } from "effect"
import * as Testing from "spar/testing"
import { lastSnap, nextOf, previousOf, snapped, snapsOf } from "../src/carouseling.ts"
import { Slides } from "./CarouselKit.tsx"

const shown = (label: string) => screen.getByLabelText(label).textContent

const button = (name: string) => screen.getByRole("button", { name })

const disabled = (name: string) => button(name).getAttribute("aria-disabled")

const visible = () =>
  screen
    .getAllByRole("group", { hidden: true })
    .filter((slide) => !slide.hasAttribute("aria-hidden"))
    .map((slide) => slide.getAttribute("aria-label"))

const tabs = () => screen.getAllByRole("tab")

const key = (on: HTMLElement, name: string) =>
  Effect.sync(() => fireEvent.keyDown(on, { key: name }))

describe("a carousel", () => {
  it.live("moves on with Next, and stops at the ends without loop", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Slides({ count: 3 }))
      yield* Testing.find("region", "Photos")

      expect(screen.getByRole("region").getAttribute("aria-roledescription")).toBe("carousel")
      expect([disabled("Previous slide"), disabled("Next slide")]).toEqual(["true", "false"])
      expect([button("Previous slide").tabIndex, button("Next slide").tabIndex]).toEqual([-1, 0])
      expect(button("Previous slide").hasAttribute("data-inactive")).toBe(true)
      expect(button("Next slide").hasAttribute("data-inactive")).toBe(false)
      expect([shown("Can previous"), shown("Can next")]).toEqual(["false", "true"])
      expect(visible()).toEqual(["1 of 3"])

      yield* Testing.click("button", "Next slide")
      yield* Testing.eventually(() => expect(shown("Index")).toBe("1"))
      expect(visible()).toEqual(["2 of 3"])
      yield* Testing.click("button", "Next slide")
      yield* Testing.eventually(() => expect(disabled("Next slide")).toBe("true"))
      expect([disabled("Previous slide"), button("Next slide").tabIndex]).toEqual(["false", -1])
      expect([shown("Can previous"), shown("Can next")]).toEqual(["true", "false"])
      yield* Testing.click("button", "Next slide")
      yield* Effect.sleep("20 millis")
      expect(shown("Index")).toBe("2")
      expect(screen.getByText("Slide 1").parentElement?.style.transform).toBe(
        "translateX(calc(-2 * var(--slide-size, 100%)))",
      )
    }),
  )

  it.live("with loop, Previous on the first goes to the last", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Slides({ count: 4, loop: true, owned: true }))
      yield* Testing.find("region", "Photos")
      expect(disabled("Previous slide")).toBe("false")

      yield* Testing.click("button", "Previous slide")
      yield* Testing.eventually(() => expect([shown("Index"), shown("Owner")]).toEqual(["3", "3"]))
      yield* Testing.click("button", "Next slide")
      yield* Testing.eventually(() => expect(shown("Index")).toBe("0"))
    }),
  )

  it.live("steps with the arrow keys on the root, and only along its orientation", () =>
    Effect.gen(function* () {
      yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Testing.mount(Slides({ count: 3 }))
          const root = yield* Testing.find("region", "Photos")

          yield* key(root, "ArrowRight")
          yield* Testing.eventually(() => expect(shown("Index")).toBe("1"))
          yield* key(root, "ArrowDown")
          yield* key(root, "ArrowLeft")
          yield* Testing.eventually(() => expect(shown("Index")).toBe("0"))
        }),
      )
      yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Testing.mount(Slides({ count: 3, orientation: "vertical" }))
          const root = yield* Testing.find("region", "Photos")

          yield* key(root, "ArrowDown")
          yield* Testing.eventually(() => expect(shown("Index")).toBe("1"))
          yield* key(root, "ArrowUp")
          yield* Testing.eventually(() => expect(shown("Index")).toBe("0"))
          expect(screen.getByText("Slide 1").parentElement?.style.transform).toContain("translateY")
          yield* key(tabs()[0] ?? document.body, "ArrowDown")
          yield* Testing.eventually(() => expect(shown("Index")).toBe("1"))
        }),
      )
      yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Testing.mount(Slides({ count: 3, withKeyboardEvents: false }))
          const root = yield* Testing.find("region", "Photos")

          yield* key(root, "ArrowRight")
          yield* Effect.sleep("20 millis")
          expect(shown("Index")).toBe("0")
        }),
      )
    }),
  )

  it.live("has one indicator per stop, a single tab stop, and arrows on it move the slide", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Slides({ count: 5, slidesToScroll: 2 }))
      yield* Testing.find("region", "Photos")
      expect(tabs().map((tab) => tab.getAttribute("aria-label"))).toEqual([
        "Go to slide 1",
        "Go to slide 2",
        "Go to slide 3",
      ])
      expect(tabs().map((tab) => tab.tabIndex)).toEqual([0, -1, -1])
      expect(visible()).toEqual(["1 of 5", "2 of 5"])

      yield* key(tabs()[0] ?? document.body, "ArrowRight")
      yield* Testing.eventually(() => expect(shown("Index")).toBe("2"))
      expect(document.activeElement?.getAttribute("aria-label")).toBe("Go to slide 2")
      expect(tabs().map((tab) => tab.getAttribute("aria-selected"))).toEqual([
        "false",
        "true",
        "false",
      ])
      yield* key(tabs()[1] ?? document.body, "Enter")
      yield* Testing.click("tab", "Go to slide 3")
      yield* Testing.eventually(() => expect(shown("Index")).toBe("4"))
      expect(visible()).toEqual(["5 of 5"])
    }),
  )
})

describe("a carousel's stops", () => {
  const track = { count: 5, step: 2, loop: false }

  it("start every step and keep within the last slide", () => {
    expect(snapsOf(track)).toEqual([0, 2, 4])
    expect(lastSnap({ count: 0, step: 1, loop: false })).toBe(0)
    expect([snapped(3, track), snapped(9, track), snapped(-1, track)]).toEqual([2, 4, 0])
    expect([nextOf(4, track), previousOf(0, track)]).toEqual([Option.none(), Option.none()])
    expect([nextOf(4, { ...track, loop: true }), previousOf(0, { ...track, loop: true })]).toEqual([
      Option.some(0),
      Option.some(4),
    ])
  })
})
