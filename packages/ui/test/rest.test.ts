import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Option } from "effect"
import * as Testing from "spar/testing"
import * as Headless from "../src/headless/index.ts"
import { OwnPages, OwnToasts, OwnVirtual } from "./RestKit.tsx"

const isDisabled = (name: string) =>
  Reflect.get(screen.getByRole("button", { name }), "disabled") === true

describe("the rest of the kit on an app's own elements", () => {
  it.live("a long list draws what is in sight, and what is scrolled to", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnVirtual)

      const region = yield* Testing.find("region", "Names")
      const first = yield* Testing.findText("Row 1")

      expect(first.getAttribute("aria-setsize")).toBe("1000")
      expect(first.style.blockSize).toBe("10px")
      expect(screen.queryByText("Row 500")).toBeNull()
      yield* Effect.sync(() => {
        Reflect.set(region, "scrollTop", 4950)
        fireEvent.scroll(region)
      })

      const later = yield* Testing.findText("Row 500")

      expect(later.getAttribute("aria-posinset")).toBe("500")
      expect(screen.queryByText("Row 1")).toBeNull()
    }),
  )

  it.live("a toast is announced and dismissed", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnToasts)
      yield* Testing.click("button", "Save")
      yield* Testing.findText("Saved")
      expect((yield* Testing.find("status", "Notifications")).textContent).toContain("Saved")
      yield* Testing.click("button", "Away")
      yield* Testing.eventually(() => expect(screen.queryByText("Saved")).toBeNull())
    }).pipe(Effect.provide(Headless.Toast.Toasts.layer)),
  )

  it.live("pages are gone to, and their progress follows", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnPages)
      yield* Testing.find("button", "Page 1")
      expect(isDisabled("Back")).toBe(true)
      yield* Testing.click("button", "On")
      yield* Testing.eventually(() =>
        expect(screen.getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe(
          "page",
        ),
      )
      expect(isDisabled("Back")).toBe(false)
      yield* Testing.click("button", "Page 5")
      yield* Testing.eventually(() => expect(isDisabled("On")).toBe(true))

      const bar = Option.fromNullishOr(
        screen.getByRole("progressbar").querySelector<HTMLElement>("b"),
      )

      expect(Option.map(bar, (found) => found.style.inlineSize)).toEqual(Option.some("100%"))
      yield* Testing.click("button", "Back")
      yield* Testing.eventually(() =>
        expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("4"),
      )
    }),
  )
})
