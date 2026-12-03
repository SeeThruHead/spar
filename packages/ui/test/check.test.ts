import { describe, expect, it } from "@effect/vitest"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Checks } from "./CheckKit.tsx"

const stateOf = (input: unknown) =>
  input instanceof HTMLInputElement
    ? { checked: input.checked, mixed: input.indeterminate, disabled: input.disabled }
    : null

describe("a checkbox outside a form", () => {
  it.live("shows checked, mixed and disabled, and says what a press asks for", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Checks)

      const everyone = yield* Testing.find("checkbox", "Everyone")
      const locked = yield* Testing.find("checkbox", "Locked")

      expect(stateOf(everyone)).toEqual({ checked: false, mixed: true, disabled: false })
      expect(stateOf(locked)).toEqual({ checked: true, mixed: false, disabled: true })

      yield* Testing.click("checkbox", "Everyone")
      yield* Testing.eventually(() =>
        expect(stateOf(everyone)).toEqual({ checked: true, mixed: false, disabled: false }),
      )
      yield* Testing.click("checkbox", "Everyone")
      yield* Testing.eventually(() =>
        expect(stateOf(everyone)).toEqual({ checked: false, mixed: false, disabled: false }),
      )
    }),
  )
})
