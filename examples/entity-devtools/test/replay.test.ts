import { readFileSync } from "node:fs"
import { expect, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Store } from "spar"
import * as Testing from "spar/testing"
import { Basket } from "../src/Basket.ts"

const saved = readFileSync(new URL("session.recording.json", import.meta.url), "utf8")

it.effect("the recorded browser session replays to the same states", () =>
  Effect.gen(function* () {
    const recording = yield* Schema.decodeEffect(Store.RecordingText)(saved)
    const last = yield* Testing.replay(Basket, recording)

    expect(last).toEqual({
      taken: { tea: 3, mug: 1 },
      left: { tea: 0, mug: 2 },
      asking: null,
      soldOut: "tea",
    })
  }),
)
