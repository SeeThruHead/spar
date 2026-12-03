import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { OwnPanel } from "./PanelKit.tsx"

describe("a dialog that is not modal", () => {
  it.live("stays open on Escape and outside presses, and its close button says so", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnPanel(undefined))

      const panel = yield* Testing.find("dialog", "What is new")

      expect(panel.getAttribute("aria-modal")).toBeNull()
      yield* Effect.sync(() => fireEvent.keyDown(document.body, { key: "Escape" }))
      yield* Effect.sync(() => fireEvent.pointerDown(screen.getByText("Outside")))
      yield* Effect.sync(() => fireEvent.click(screen.getByText("Outside")))
      expect(screen.getByRole("dialog")).toBe(panel)

      yield* Testing.click("button", "Close")
      yield* Testing.gone("dialog")
      expect(screen.getByLabelText("Closed by").textContent).toBe("press")
    }),
  )

  it.live("is named by its label when it is given one", () =>
    Effect.gen(function* () {
      yield* Testing.mount(OwnPanel("News"))
      yield* Testing.find("dialog", "News")
    }),
  )
})
