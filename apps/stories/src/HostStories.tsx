import { Effect, Schema, Stream } from "effect"
import { Part, Reactive, UiState, View } from "spar"
import type { Action } from "spar"

type Spot = { readonly x: number; readonly size: number }

const drawn = (context: CanvasRenderingContext2D, { x, size }: Spot): Effect.Effect<void> =>
  Effect.sync(() => {
    context.clearRect(0, 0, 200, 100)
    context.fillRect(x, 20, size, size)
  })

const painting = (spot: Reactive.Reactive<Spot>) =>
  Effect.fnUntraced(function* (canvas: HTMLCanvasElement) {
    const context = yield* Effect.acquireRelease(
      Effect.sync(() => canvas.getContext("2d")),
      (held) => Effect.sync(() => held?.reset()),
    )
    if (context === null) return

    yield* Stream.runForEach(spot.changes, (now) => drawn(context, now))
  })

export const HostStory = Effect.fn("HostStory")(
  function* () {
    const x = yield* UiState.make("x", Schema.Int, 10)
    const size = yield* UiState.make("size", Schema.Int, 20)
    const both = yield* Reactive.zip(x, size)
    const spot = Reactive.map(both, ([left, side]) => ({ x: left, size: side }))
    const shown = yield* UiState.make("shown", Schema.Boolean, true)
    const onMove: Action = UiState.update(x, (now) => now + 60)

    return {
      canvas: yield* Part.host("canvas", painting(spot)),
      shown: UiState.value(shown),
      onMove,
      onFlip: UiState.update(shown, (now) => !now),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Host</h1>
        {props.shown ? (
          <canvas use={props.canvas} role="img" aria-label="A square" width={200} height={100} />
        ) : null}
        <p>
          <button type="button" class="spar-button" onClick={props.onMove}>
            Move
          </button>{" "}
          <button type="button" class="spar-button" onClick={props.onFlip}>
            Show or hide
          </button>
        </p>
      </section>
    )),
  ),
)
