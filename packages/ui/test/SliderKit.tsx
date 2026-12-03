import { Effect, Schema } from "effect"
import { Part, Reactive, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

type Setup = {
  readonly initial: ReadonlyArray<number>
  readonly labels: ReadonlyArray<string>
  readonly thumbs?: number
  readonly minRange?: number
  readonly pushOnOverlap?: boolean
  readonly disabled?: boolean
  readonly orientation?: Headless.Slider.Orientation
}

const bounds = { min: 0, max: 100, step: 5 }

export const Own = (setup: Setup) =>
  Effect.fn("Own")(
    function* () {
      const thumbs = setup.thumbs ?? setup.labels.length
      const slider = yield* Headless.Slider.make({ ...setup, bounds, value: null })
      const fractions = yield* Reactive.zip(slider.fraction(0), slider.fraction(thumbs - 1))

      return {
        track: slider.track,
        first: slider.thumb(0),
        second: thumbs > 1 ? slider.thumb(1) : Part.make({}),
        values: Reactive.map(slider.values, (now) => now.join(" ")),
        fractions: Reactive.map(fractions, (both) => both.join(" ")),
      }
    },
    Effect.map(
      View.of(({ track, first, second, values, fractions }) => (
        <main>
          <div aria-label="Track" use={track}>
            <span use={first} />
            <span use={second} />
          </div>
          <output aria-label="Values">{values}</output>
          <output aria-label="Fractions">{fractions}</output>
        </main>
      )),
    ),
  )

export const Lent = Effect.fn("Lent")(
  function* () {
    const kept = yield* UiState.make("kept", Schema.Array(Schema.Finite), [30])
    const asked = yield* UiState.make("asked", Schema.String, "")
    const slider = yield* Headless.Slider.make({
      bounds,
      labels: ["Lent"],
      value: {
        value: kept,
        onAsk: (next, reason) => UiState.set(asked, `${next.join(" ")} ${reason}`),
      },
    })

    return { thumb: slider.thumb(0), asked: UiState.value(asked) }
  },
  Effect.map(
    View.of(({ thumb, asked }) => (
      <main>
        <span use={thumb} />
        <output aria-label="Asked">{asked}</output>
      </main>
    )),
  ),
)
