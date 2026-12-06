import { describe, it } from "@effect/vitest"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { Named } from "./NameKit.tsx"

describe("accessible names", () => {
  it.live("follow a live value", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Named)
      yield* Testing.find("tablist", "Inbox")
      yield* Testing.find("dialog", "Inbox")
      yield* Testing.click("button", "Rename")
      yield* Testing.find("tablist", "Archive")
      yield* Testing.find("dialog", "Archive")
    }),
  )
})
