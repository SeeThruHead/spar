import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Deleting, Sound } from "./ConfirmKit.tsx"

const project = () => screen.getByLabelText("Project").textContent

const opened = Effect.gen(function* () {
  yield* Testing.mount(Deleting)
  yield* Testing.click("button", "Delete project")

  return yield* Testing.find("alertdialog", "Delete the project?")
})

describe("an alert dialog", () => {
  it.live("names and describes itself, and starts on the way out", () =>
    Effect.gen(function* () {
      const dialog = yield* opened
      const described = document.getElementById(dialog.getAttribute("aria-describedby") ?? "")

      expect(described?.textContent).toBe("This cannot be undone.")
      expect(dialog.getAttribute("aria-modal")).toBe("true")
      yield* Testing.eventually(() => expect(document.activeElement?.textContent).toBe("Keep it"))
    }).pipe(Effect.scoped),
  )

  it.live("runs the action only when confirmed", () =>
    Effect.gen(function* () {
      yield* opened
      yield* Testing.click("button", "Delete")
      yield* Testing.gone("alertdialog")
      yield* Testing.eventually(() => expect(project()).toBe("deleted"))
    }).pipe(Effect.scoped),
  )

  it.live("goes away, with nothing done, on its cancel button and on Escape", () =>
    Effect.gen(function* () {
      yield* opened
      yield* Testing.click("button", "Keep it")
      yield* Testing.gone("alertdialog")
      yield* Testing.click("button", "Delete project")
      yield* Testing.find("alertdialog")
      yield* Testing.press("Escape")
      yield* Testing.gone("alertdialog")
      expect(project()).toBe("kept")
    }).pipe(Effect.scoped),
  )

  it.live("stays when what is behind it is pressed", () =>
    Effect.gen(function* () {
      const dialog = yield* opened

      yield* Effect.sync(() => {
        fireEvent.pointerDown(document.body)
        fireEvent.click(dialog.parentElement ?? dialog)
      })
      yield* Effect.sleep("20 millis")
      expect(screen.queryByRole("alertdialog")).not.toBeNull()
    }).pipe(Effect.scoped),
  )
})

describe("a slider", () => {
  it.live("is a native range with its limits, and shows the field's value", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Sound)

      const slider = yield* Testing.find("slider", "Volume")

      expect(["min", "max", "step"].map((name) => slider.getAttribute(name))).toEqual([
        "0",
        "100",
        "5",
      ])
      yield* Testing.fill("slider", "Volume", "55")
      yield* Testing.findText("55")
      yield* Testing.click("button", "Save")
      yield* Testing.eventually(() => expect(screen.getByLabelText("Saved").textContent).toBe("55"))
    }).pipe(Effect.scoped),
  )

  it.live("says what is wrong with the value", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Sound)
      yield* Testing.fill("slider", "Volume", "95")
      yield* Testing.click("button", "Save")
      yield* Testing.findText("That is too loud")
      expect(screen.getByRole("slider").getAttribute("aria-invalid")).toBe("true")
      expect(screen.getByLabelText("Saved").textContent).toBe("nothing")
    }).pipe(Effect.scoped),
  )
})
