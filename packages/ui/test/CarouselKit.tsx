import { Effect, Schema } from "effect"
import { Reactive, UiState, View } from "spar"
import * as Headless from "../src/headless/index.ts"

type Setup = {
  readonly count: number
  readonly loop?: boolean
  readonly orientation?: Headless.Carousel.Orientation
  readonly slidesToScroll?: number
  readonly withKeyboardEvents?: boolean
  readonly owned?: boolean
}

export const Slides = ({ owned, ...setup }: Setup) =>
  Effect.fn("Slides")(
    function* () {
      const index = yield* UiState.make("slide", Schema.Int, 0)
      const carousel = yield* Headless.Carousel.make({
        ...setup,
        label: "Photos",
        index: owned === true ? { value: index, onAsk: (next) => UiState.set(index, next) } : null,
      })

      return {
        ...carousel,
        owner: UiState.value(index),
        canPreviousText: Reactive.map(carousel.canPrevious, String),
        canNextText: Reactive.map(carousel.canNext, String),
      }
    },
    Effect.map(
      View.of((carousel) => (
        <main>
          <section use={carousel.root}>
            <div use={carousel.container}>
              {carousel.slides.map((slide) => (
                <div key={slide.slide} use={slide.part}>
                  Slide {slide.slide + 1}
                </div>
              ))}
            </div>
            <button use={carousel.previous}>‹</button>
            <button use={carousel.next}>›</button>
            <div use={carousel.indicatorList}>
              {carousel.indicators.map((indicator) => (
                <button key={indicator.snap} use={indicator.part} />
              ))}
            </div>
          </section>
          <output aria-label="Index">{carousel.index}</output>
          <output aria-label="Owner">{carousel.owner}</output>
          <output aria-label="Can previous">{carousel.canPreviousText}</output>
          <output aria-label="Can next">{carousel.canNextText}</output>
        </main>
      )),
    ),
  )
