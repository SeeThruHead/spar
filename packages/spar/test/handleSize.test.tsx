import { afterEach, describe, expect, it, vi } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Handle, Reactive, UiState, View } from "spar"
import * as Testing from "spar/testing"

const told = vi.fn<(fire: () => void) => void>()
const watching = vi.fn<(node: Element) => void>()
const stopped = vi.fn<() => void>()

class Watcher {
  constructor(fire: () => void) {
    told(fire)
  }

  observe(node: Element): void {
    watching(node)
  }

  disconnect(): void {
    stopped()
  }
}

const Sized = Effect.fn("Sized")(
  function* () {
    const viewport = yield* Handle.make
    const size = yield* Handle.size(viewport)

    return {
      viewport,
      shown: Reactive.map(
        size,
        ({ width, height, scrollWidth, scrollHeight }) =>
          `${width}x${height} of ${scrollWidth}x${scrollHeight}`,
      ),
    }
  },
  Effect.map(
    View.of(({ viewport, shown }) => (
      <main>
        <div ref={viewport} aria-label="Viewport">
          <p>content</p>
        </div>
        <output aria-label="Size">{shown}</output>
      </main>
    )),
  ),
)

const Toggled = Effect.fn("Toggled")(
  function* () {
    const viewport = yield* Handle.make
    const size = yield* Handle.size(viewport)
    const open = yield* UiState.make("open", Schema.Boolean, false)

    return {
      viewport,
      open: UiState.value(open),
      onToggle: UiState.update(open, (now) => !now),
      shown: Reactive.map(size, ({ height, scrollHeight }) => `${height} of ${scrollHeight}`),
    }
  },
  Effect.map(
    View.of(({ viewport, open, onToggle, shown }) => (
      <main>
        <button onClick={onToggle}>Toggle</button>
        {open ? <div ref={viewport} aria-label="Viewport" /> : null}
        <output aria-label="Size">{shown}</output>
      </main>
    )),
  ),
)

const sized = (scrollHeight: number) => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100)
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(50)
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(100)
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(scrollHeight)
}

const shown = () => document.querySelector("output")?.textContent

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  told.mockClear()
  watching.mockClear()
  stopped.mockClear()
})

describe("a handle's size", () => {
  it.live("follows the element and its content as they resize, and stops watching on unmount", () =>
    Effect.gen(function* () {
      vi.stubGlobal("ResizeObserver", Watcher)
      sized(200)

      const kept = yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Testing.mount(Sized)
          yield* Testing.eventually(() => expect(shown()).toBe("100x50 of 100x200"))
          expect(watching.mock.calls.map(([node]) => node.tagName)).toEqual(["DIV", "P"])

          sized(400)
          yield* Effect.sync(() => told.mock.calls[0]?.[0]())
          yield* Testing.eventually(() => expect(shown()).toBe("100x50 of 100x400"))

          const viewport = document.querySelector("[aria-label=Viewport]")

          sized(600)
          yield* Effect.sync(() => viewport?.append(document.createElement("section")))
          yield* Testing.eventually(() => expect(shown()).toBe("100x50 of 100x600"))
          expect(watching.mock.calls.at(-1)?.[0].tagName).toBe("SECTION")

          yield* Effect.sync(() => viewport?.append("text"))
          yield* Effect.sleep("20 millis")
          expect(watching.mock.calls.at(-1)?.[0].tagName).toBe("SECTION")

          return viewport
        }),
      )

      expect(stopped).toHaveBeenCalled()

      const before = watching.mock.calls.length

      yield* Effect.sync(() => kept?.append(document.createElement("aside")))
      yield* Effect.sleep("20 millis")
      expect(watching.mock.calls.length).toBe(before)
    }),
  )

  it.live(
    "reads zero until something is attached, and follows the element each time it is drawn",
    () =>
      Effect.gen(function* () {
        vi.stubGlobal("ResizeObserver", Watcher)
        sized(200)

        yield* Testing.mount(Toggled)
        yield* Testing.find("button", "Toggle")
        expect(shown()).toBe("0 of 0")

        yield* Testing.click("button", "Toggle")
        yield* Testing.eventually(() => expect(shown()).toBe("50 of 200"))
        yield* Testing.click("button", "Toggle")
        sized(300)
        yield* Testing.click("button", "Toggle")
        yield* Testing.eventually(() => expect(shown()).toBe("50 of 300"))
      }),
  )
})
