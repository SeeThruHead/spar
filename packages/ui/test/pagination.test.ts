import { describe, expect, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import * as Testing from "spar/testing"
import { stepsOf } from "../src/headless/Pagination.ts"
import { Paging } from "./PagingKit.tsx"

const small = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 3 }))

const upTo40 = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 40 }))

const shown = (page: number, pages: number, siblings: number, boundaries: number): string =>
  stepsOf(page, pages, { siblings, boundaries })
    .map((step) => (step.isGap ? "…" : step.page))
    .join(" ")

const at = (page: string) =>
  Testing.eventually(() => expect(screen.getByLabelText("At").textContent).toBe(page))

const disabled = (name: string) => Reflect.get(screen.getByRole("button", { name }), "disabled")

describe("pagination with siblings, boundaries and a start", () => {
  it("keeps the given pages at each end and beside this one", () => {
    expect(shown(10, 20, 2, 2)).toBe("1 2 … 8 9 10 11 12 … 19 20")
    expect(shown(10, 20, 0, 1)).toBe("1 … 10 … 20")
    expect(shown(10, 20, 1, 0)).toBe("9 10 11")
    expect(shown(1, 20, 1, 3)).toBe("1 2 3 … 18 19 20")
  })

  it.prop(
    "goes up without repeating inside its range, keeps the ends, the siblings and this page, and gaps hide two or more",
    [small, small, upTo40, upTo40, Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 5 }))],
    ([siblings, boundaries, one, other, start]) => {
      const page = start + Math.min(one, other)
      const pages = start + Math.max(one, other)
      const steps = stepsOf(page, pages, { siblings, boundaries, start })
      const numbers = steps.flatMap((step) => (step.isGap ? [] : [step.page]))
      const jumps = numbers.slice(1).map((next, index) => next - (numbers[index] ?? next))
      const wanted = [
        ...Array.from({ length: boundaries }, (_, index) => start + index),
        ...Array.from({ length: siblings * 2 + 1 }, (_, index) => page - siblings + index),
        ...Array.from({ length: boundaries }, (_, index) => pages - index),
      ].filter((each) => each >= start && each <= pages)

      expect(numbers).toEqual([...new Set(numbers)].toSorted((left, right) => left - right))
      expect(numbers.every((each) => each >= start && each <= pages)).toBe(true)
      expect(wanted.filter((each) => !numbers.includes(each))).toEqual([])
      expect(jumps.filter((jump) => jump > 1).length).toBe(steps.length - numbers.length)
      expect(jumps).not.toContain(2)
    },
  )
})

describe("pagination parts", () => {
  it.live("goes to the first and last pages, from a start of zero, naming pages as told", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Paging({ label: (page) => `Go to ${page}` }))
      yield* at("3")
      yield* Testing.click("button", "First")
      yield* at("0")
      expect([disabled("First"), disabled("Back"), disabled("Last")]).toEqual([true, true, false])
      yield* Testing.click("button", "Last")
      yield* at("12")
      expect([disabled("On"), disabled("Last"), disabled("First")]).toEqual([true, true, false])
      yield* Testing.click("button", "Go to 11")
      yield* at("11")
    }),
  )

  it.live("names a page by its number when the label is null, and disables everything", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Paging({ label: null, disabled: true }))
      yield* Testing.find("button", "3")

      expect(["First", "Back", "2", "3", "On", "Last"].map((name) => disabled(name))).toEqual([
        true,
        true,
        true,
        true,
        true,
        true,
      ])
      expect(screen.getByRole("button", { name: "3" }).getAttribute("aria-current")).toBe("page")
    }),
  )
})
