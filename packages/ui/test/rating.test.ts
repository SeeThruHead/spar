import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Rating } from "./RatingKit.tsx"

const radio = (name: string) => screen.getByRole("radio", { name })

const key = (name: string, pressed: string) =>
  Effect.sync(() => fireEvent.keyDown(radio(name), { key: pressed }))

const shown = (label: string) => screen.getByLabelText(label).textContent

describe("a radio group in manual mode", () => {
  it.live("moves a preview on the arrows, skipping a disabled choice, and picks on Enter", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Rating)
      yield* Testing.find("radiogroup", "Stars")
      yield* Effect.sync(() => radio("One star").focus())
      yield* Testing.eventually(() => expect(shown("Previewed")).toBe("1"))

      yield* key("One star", "ArrowRight")
      yield* Testing.eventually(() =>
        expect([document.activeElement, shown("Previewed")]).toEqual([radio("Two stars"), "2"]),
      )
      const browserMoved = yield* key("Two stars", "ArrowRight")

      yield* Testing.eventually(() => expect(shown("Previewed")).toBe("4"))
      expect([browserMoved, shown("Picked")]).toEqual([false, ""])
      expect(radio("Three stars")).toHaveProperty("disabled", true)
      expect(yield* key("Four stars", "a")).toBe(true)
      yield* key("Four stars", "Enter")
      yield* Testing.eventually(() => expect(shown("Picked")).toBe("4"))
      expect(radio("Four stars")).toHaveProperty("checked", true)

      yield* key("Four stars", "Home")
      yield* Testing.eventually(() => expect(shown("Previewed")).toBe("1"))
      expect(shown("Picked")).toBe("4")
    }),
  )

  it.live("picks on a press, and clears the preview when focus leaves", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Rating)
      yield* Testing.click("radio", "Two stars")
      yield* Testing.eventually(() => expect(shown("Picked")).toBe("2"))

      yield* Effect.sync(() => radio("Two stars").focus())
      yield* Testing.eventually(() => expect(shown("Previewed")).toBe("2"))
      yield* Effect.sync(() => radio("Two stars").blur())
      yield* Testing.eventually(() => expect(shown("Previewed")).toBe("none"))
    }),
  )
})
