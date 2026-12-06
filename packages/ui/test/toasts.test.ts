import { describe, expect, it } from "@effect/vitest"
import { screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import * as Testing from "spar/testing"
import * as Headless from "../src/headless/index.ts"
import {
  Position,
  initial,
  queued,
  shown,
  shownAt,
  started,
  stopped,
  timersOf,
  withShown,
} from "../src/headless/toasting.ts"
import { Regions } from "./ToastKit.tsx"

const { Toasts } = Headless.Toast

const ids = (toasts: ReadonlyArray<{ readonly id: string }>) => toasts.map(({ id }) => id)

const showingNow = Effect.flatMap(Effect.service(Toasts), ({ showing }) =>
  Effect.map(showing.get, ids),
)

const queuedNow = Effect.flatMap(Effect.service(Toasts), (toasts) =>
  Effect.map(toasts.queued.get, ids),
)

describe("the toast queue", () => {
  it.prop(
    "shows at most the limit at each place, in order of priority then arrival, and queues the rest",
    [
      Schema.Array(
        Schema.Tuple([Position, Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 3 }))]),
      ),
      Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 4 })),
    ],
    ([made, limit]) => {
      const state = made.reduce(
        (now, [position, priority], index) =>
          withShown(now, { id: `t${index}`, message: "m", tone: "info", position, priority }),
        { ...initial, settings: { ...initial.settings, limit } },
      )
      const all = [...shown(state), ...queued(state)]

      expect(ids(all).toSorted()).toEqual(made.map((_, index) => `t${index}`).toSorted())
      Position.literals.forEach((position) => {
        const here = shownAt(state, position)
        const ranks = here.map((toast) => toast.priority ?? 0)

        expect(here.length).toBeLessThanOrEqual(limit)
        expect(ranks).toEqual(ranks.toSorted((one, other) => other - one))
      })
      expect(timersOf(state).length).toBe(shown(state).length)
      expect(started(timersOf(state), timersOf(state))).toEqual([])
      expect(stopped(timersOf(state), [])).toHaveLength(timersOf(state).length)
    },
  )
})

describe("the toasts service", () => {
  it.live("closes each toast after its own wait, never for false, and restarts it on update", () =>
    Effect.gen(function* () {
      const toasts = yield* Toasts

      yield* toasts.show({ id: "quick", message: "Saved" })
      yield* toasts.show({ id: "stays", message: "Offline", tone: "problem", autoClose: false })
      yield* toasts.show({ id: "slow", message: "Uploading", autoClose: 120, data: { pct: 0 } })
      expect(yield* showingNow).toEqual(["quick", "stays", "slow"])

      yield* Effect.sleep("80 millis")
      expect(yield* showingNow).toEqual(["stays", "slow"])
      yield* toasts.update({ id: "slow", message: "Uploaded", data: { pct: 100 } })
      yield* Effect.sleep("80 millis")

      const [, slow] = yield* toasts.showing.get

      expect([slow?.message, slow?.data, slow?.tone]).toEqual(["Uploaded", { pct: 100 }, "info"])
      yield* Effect.sleep("80 millis")
      expect(yield* showingNow).toEqual(["stays"])
      yield* toasts.dismiss("stays")
      expect(yield* showingNow).toEqual([])
    }).pipe(Effect.provide(Toasts.layerWith({ autoClose: 40 }))),
  )

  it.live("keeps a limit at each place, lets a queued toast in when one goes, and cleans", () =>
    Effect.gen(function* () {
      const toasts = yield* Toasts

      yield* Effect.forEach(["a", "b", "c"], (id) => toasts.show({ id, message: id }))
      yield* toasts.show({ id: "a", message: "again" })
      yield* toasts.show({ id: "top", message: "up", position: "top-left" })
      yield* toasts.show({ id: "urgent", message: "now", priority: 1 })
      expect(yield* showingNow).toEqual(["top", "urgent", "a"])
      expect(yield* queuedNow).toEqual(["b", "c"])
      expect(ids(yield* toasts.at("top-left").get)).toEqual(["top"])

      yield* toasts.dismiss("urgent")
      expect(yield* showingNow).toEqual(["top", "a", "b"])
      yield* toasts.cleanQueue
      expect(yield* queuedNow).toEqual([])
      expect(yield* showingNow).toEqual(["top", "a", "b"])
      yield* toasts.clean
      expect(yield* showingNow).toEqual([])
    }).pipe(Effect.provide(Toasts.layerWith({ limit: 2, autoClose: false }))),
  )

  it.live("names toasts it is not given an id for, and draws a region for each place", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Regions)
      yield* Testing.click("button", "Notify")
      yield* Testing.eventually(() => expect(screen.getByText("Hello")).toBeTruthy())

      const region = screen.getByRole("status", { name: "Notifications top center" })

      expect(region.getAttribute("data-position")).toBe("top-center")
      expect(region.textContent).toContain("Hello")
      expect(screen.getAllByRole("status")).toHaveLength(6)
    }).pipe(Effect.provide(Toasts.layer)),
  )
})
