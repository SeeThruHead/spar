import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Levels } from "./LevelKit.tsx"

const shown = (label: string) => screen.getByLabelText(label).textContent

const climb = () => screen.getAllByRole("button")[0] ?? document.body

const climbed = Effect.sync(() => fireEvent.click(climb()))

describe("a calendar's levels", () => {
  it.live("climbs from month to year to decade, and comes down on a pick", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Levels)
      yield* Testing.eventually(() => expect(climb().textContent).toBe("November 2026"))

      yield* climbed
      yield* Testing.eventually(() =>
        expect([shown("Level"), climb().textContent]).toEqual(["year", "2026"]),
      )
      yield* climbed
      yield* Testing.eventually(() =>
        expect([shown("Level"), climb().textContent]).toEqual(["decade", "2020 – 2029"]),
      )
      expect(climb()).toHaveProperty("disabled", true)

      yield* Testing.click("button", "Next decade")
      yield* Testing.eventually(() => expect(shown("Page")).toBe("2030-11"))
      yield* Testing.click("button", "2033")
      yield* Testing.eventually(() =>
        expect([shown("Level"), shown("Page")]).toEqual(["year", "2033-11"]),
      )
      yield* Testing.click("button", "Previous year")
      yield* Testing.eventually(() => expect(shown("Page")).toBe("2032-11"))
      yield* Testing.click("button", "March 2032")
      yield* Testing.eventually(() =>
        expect([shown("Level"), shown("Page"), climb().textContent]).toEqual([
          "month",
          "2032-03",
          "March 2032",
        ]),
      )
    }),
  )
})
