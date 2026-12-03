import { describe, expect, it } from "@effect/vitest"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Assignees } from "./MenuTextKit.tsx"

describe("a menu's text", () => {
  it.live("follows a live value while the menu stays open", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Assignees)

      const trigger = yield* Testing.find("button", "Assignees")

      expect(trigger.textContent).toBe("Nobody")
      yield* Testing.click("button", "Assignees")
      yield* Testing.click("menuitemcheckbox", "Ada")
      yield* Testing.eventually(() => expect(trigger.textContent).toBe("Ada"))
      yield* Testing.find("menu", "Assignees")
      expect(trigger.getAttribute("aria-expanded")).toBe("true")
      yield* Testing.click("menuitemcheckbox", "Ada")
      yield* Testing.eventually(() => expect(trigger.textContent).toBe("Nobody"))
    }),
  )
})
