import { afterEach, describe, expect, it, vi } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect, Schema } from "effect"
import * as Testing from "spar/testing"
import {
  axesOf,
  cornerOf,
  draggedTo,
  offsetOf,
  reached,
  thumbOf,
  trackOf,
} from "../src/headless/scrolling.ts"
import type { Look, Now } from "../src/headless/scrolling.ts"
import { Area } from "./ScrollKit.tsx"

class Watcher {
  constructor(fire: () => void) {
    queueMicrotask(fire)
  }

  observe(): void {}

  disconnect(): void {}
}

type Added = ReadonlyArray<{ readonly addedNodes: ReadonlyArray<Node> }>

const mutated = vi.fn<(fire: (changes: Added) => void, node: Node) => void>()

class Mutations {
  readonly fire: (changes: Added) => void

  constructor(fire: (changes: Added) => void) {
    this.fire = fire
  }

  observe(node: Node): void {
    mutated(this.fire, node)
  }

  disconnect(): void {}
}

const scrolledTo = vi.fn<(top: number) => void>()

const leftTo = vi.fn<(left: number) => void>()

const laidOut = (top: number, wide = 100, tall = 400) => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100)
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100)
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(wide)
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(tall)
  vi.spyOn(Element.prototype, "scrollLeft", "get").mockReturnValue(0)
  vi.spyOn(Element.prototype, "scrollLeft", "set").mockImplementation(leftTo)
  vi.spyOn(Element.prototype, "scrollTop", "get").mockReturnValue(top)
  vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(scrolledTo)
}

const viewport = () => screen.getByRole("region", { name: "Log" })

const scroll = (top: number) =>
  Effect.sync(() => {
    laidOut(top)
    fireEvent.scroll(viewport())
  })

const grown = (top: number, tall: number) =>
  Effect.sync(() => {
    const line = document.createElement("p")

    laidOut(top, 100, tall)
    viewport().append(line)
    mutated.mock.calls
      .filter(([, watched]) => watched === viewport())
      .forEach(([fire]) => fire([{ addedNodes: [line] }]))
  })

const shown = (label: string) => screen.getByLabelText(label).textContent

const state = (label: string) => screen.getByLabelText(label).getAttribute("data-state")

const mounted = Effect.fnUntraced(function* (setup: Parameters<typeof Area>[0], wide = 100) {
  vi.stubGlobal("ResizeObserver", Watcher)
  vi.stubGlobal("MutationObserver", Mutations)
  laidOut(0, wide)
  yield* Testing.mount(Area(setup))
  yield* Testing.find("region", "Log")
  yield* Testing.eventually(() =>
    expect(screen.getByLabelText("Thumb").getAttribute("data-state")).toBe("visible"),
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  scrolledTo.mockClear()
  mutated.mockClear()
})

const look: Look = { type: "always", bars: "xy", barSize: 12 }

const nowAt = (y: number, height: number): Now => ({
  size: { width: 100, height: 100, scrollWidth: 100, scrollHeight: height },
  position: { x: 0, y },
  seen: { shown: false, token: 0, drag: null },
})

describe("scroll area geometry", () => {
  it.prop(
    "keeps the thumb inside its track, from the top to the bottom of the content",
    [
      Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 2000 })),
      Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 2000 })),
    ],
    ([content, at]) => {
      const now = nowAt(Math.min(at, Math.max(0, content - 100)), content)
      const track = trackOf(now, look, "y")
      const thumb = thumbOf(now, look, "y")
      const offset = offsetOf(now, look, "y")

      expect(thumb).toBeLessThanOrEqual(track)
      expect(offset).toBeGreaterThanOrEqual(0)
      expect(offset + thumb).toBeLessThanOrEqual(track + 1e-9)
    },
  )

  it("sizes the corner only for two bars, and maps a drag onto the content", () => {
    const now = nowAt(0, 400)

    expect(axesOf("none")).toEqual([])
    expect(cornerOf(now, look)).toBe(12)
    expect(cornerOf(now, { ...look, bars: "y" })).toBe(0)
    expect(cornerOf(now, { ...look, type: "never" })).toBe(0)
    expect(trackOf(now, look, "y")).toBe(84)
    expect(thumbOf(now, look, "y")).toBe(21)
    expect(draggedTo(now, look, { axis: "y", pointer: 0, scroll: 0 }, 21)).toBe(100)
    expect(draggedTo(now, look, { axis: "y", pointer: 0, scroll: 0 }, 999)).toBe(300)
    expect(draggedTo(now, look, { axis: "y", pointer: 0, scroll: 0 }, -5)).toBe(0)
    expect(draggedTo(nowAt(0, 100), look, { axis: "y", pointer: 0, scroll: 0 }, 50)).toBe(0)
    expect(thumbOf(nowAt(0, 0), look, "y")).toBe(18)
    expect(offsetOf(nowAt(0, 50), look, "y")).toBe(0)
    expect(reached(now.size, { x: 0, y: 10 }, { x: 0, y: 0 })).toEqual(["top"])
    expect(reached(now.size, { x: 0, y: 10 }, { x: 0, y: 300 })).toEqual(["bottom"])
    expect(reached(now.size, { x: 0, y: 300 }, { x: 0, y: 299.5 })).toEqual([])
  })
})

describe("a headless scroll area", () => {
  it.live("shows its bars on hover and hides them a while after the pointer leaves", () =>
    Effect.gen(function* () {
      yield* mounted({})

      expect(state("Vertical")).toBe("hidden")
      expect(state("Horizontal")).toBe("hidden")
      expect(screen.getByLabelText("Thumb").style.height).toBe("24px")
      yield* Effect.sync(() => fireEvent.pointerEnter(screen.getByLabelText("Root")))
      yield* Testing.eventually(() => expect(state("Vertical")).toBe("visible"))
      expect(screen.getByLabelText("Thumb").style.height).toBe("21px")
      expect(state("Horizontal")).toBe("hidden")
      expect(shown("Visible")).toBe("true")
      expect(screen.getByLabelText("Corner").style.width).toBe("12px")
      expect([shown("Corner size"), shown("Overflow across")]).toEqual(["12", "false"])
      yield* Effect.sync(() => fireEvent.pointerLeave(screen.getByLabelText("Root")))
      expect(state("Vertical")).toBe("visible")
      yield* Testing.eventually(() => expect(state("Vertical")).toBe("hidden"))
      expect(screen.getByLabelText("Corner").hasAttribute("data-hidden")).toBe(true)
      expect(shown("Corner size")).toBe("0")
    }),
  )

  it.live("follows the viewport's scroll, telling the owner where it is and what it reached", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "always" })

      yield* scroll(300)
      yield* Testing.eventually(() => expect(shown("Moved")).toBe("0 300"))
      expect(shown("Edges")).toBe("bottom")
      expect(screen.getByLabelText("Thumb").style.transform).toBe("translate3d(0, 63px, 0)")
      yield* scroll(300)
      yield* scroll(0)
      yield* Testing.eventually(() => expect(shown("Edges")).toBe("bottom top"))
      expect(viewport().style.overflowY).toBe("scroll")
    }),
  )

  it.live("drags the thumb to scroll the viewport in proportion, until let go", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "scroll" })

      const thumb = screen.getByLabelText("Thumb")

      scrolledTo.mockClear()
      yield* Effect.sync(() => fireEvent.pointerMove(thumb, { clientY: 30 }))
      expect(scrolledTo).not.toHaveBeenCalled()
      yield* Effect.sync(() => fireEvent.pointerDown(thumb, { clientY: 0 }))
      yield* Testing.eventually(() => expect(thumb.hasAttribute("data-dragging")).toBe(true))
      expect(state("Vertical")).toBe("visible")
      yield* Effect.sync(() => fireEvent.pointerMove(thumb, { clientY: 21 }))
      yield* Testing.eventually(() => expect(scrolledTo).toHaveBeenLastCalledWith(100))
      yield* Effect.sync(() => fireEvent.pointerUp(thumb))
      yield* Testing.eventually(() => expect(thumb.hasAttribute("data-dragging")).toBe(false))
      yield* Testing.eventually(() => expect(state("Vertical")).toBe("hidden"))
      yield* Effect.sync(() => fireEvent.pointerUp(thumb))
    }),
  )

  it.live("keeps its bars while the pointer comes back, or a drag starts, before they hide", () =>
    Effect.gen(function* () {
      yield* mounted({})

      const root = screen.getByLabelText("Root")

      yield* Effect.sync(() => fireEvent.pointerEnter(root))
      yield* Effect.sync(() => fireEvent.pointerLeave(root))
      yield* Effect.sync(() => fireEvent.pointerEnter(root))
      yield* Effect.sleep("60 millis")
      expect(state("Vertical")).toBe("visible")

      yield* Effect.sync(() => fireEvent.pointerLeave(root))
      yield* Effect.sync(() =>
        fireEvent.pointerDown(screen.getByLabelText("Thumb"), { clientY: 0 }),
      )
      yield* Effect.sleep("60 millis")
      expect(state("Vertical")).toBe("visible")
      yield* Effect.sync(() => fireEvent.pointerUp(screen.getByLabelText("Thumb")))
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Thumb").hasAttribute("data-dragging")).toBe(false),
      )
    }),
  )

  it.live("drags a horizontal thumb across", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "always" }, 400)

      const across = screen.getByLabelText("Across")

      leftTo.mockClear()
      yield* Effect.sync(() => fireEvent.pointerDown(across, { clientX: 0, clientY: 50 }))
      yield* Effect.sync(() => fireEvent.pointerMove(across, { clientX: 21, clientY: 90 }))
      yield* Testing.eventually(() => expect(leftTo).toHaveBeenLastCalledWith(100))
      yield* Effect.sync(() => fireEvent.pointerUp(across))
      expect(shown("Overflow across")).toBe("true")
    }),
  )

  it.live("scrolls quietly when no one is told", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "always", silent: true })

      yield* scroll(300)
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Thumb").style.transform).toBe("translate3d(0, 63px, 0)"),
      )
      expect(shown("Moved")).toBe("")
      expect(shown("Edges")).toBe("")
    }),
  )

  it.live("shows its bars while scrolling when its type is scroll", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "scroll" })

      yield* Effect.sync(() => fireEvent.pointerEnter(screen.getByLabelText("Root")))
      expect(state("Vertical")).toBe("hidden")
      yield* scroll(40)
      yield* Testing.eventually(() => expect(state("Vertical")).toBe("visible"))
      yield* Testing.eventually(() => expect(state("Vertical")).toBe("hidden"))
    }),
  )

  it.live("draws only the bars it is given, and none when told never", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "never", scrollbars: "y" })

      expect(state("Vertical")).toBe("hidden")
      expect(screen.getByLabelText("Vertical").hasAttribute("data-hidden")).toBe(true)
      expect(viewport().style.overflowX).toBe("hidden")
      expect(screen.getByLabelText("Corner").style.width).toBe("0px")
    }),
  )

  it.live("shows a bar whenever its content overflows when its type is auto", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "auto", scrollbars: "x" })

      expect(state("Horizontal")).toBe("hidden")
      expect(screen.getByLabelText("Thumb").getAttribute("data-state")).toBe("visible")
      expect(viewport().style.overflowY).toBe("hidden")
    }),
  )

  it.live("stays at the end while pinned, holds a place scrolled away, and pins again", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "always", stick: true })
      yield* Testing.eventually(() => expect(scrolledTo).toHaveBeenLastCalledWith(300))
      expect(shown("Pinned")).toBe("true")

      yield* grown(300, 600)
      yield* Testing.eventually(() => expect(scrolledTo).toHaveBeenLastCalledWith(500))
      yield* scroll(500)
      expect(shown("Pinned")).toBe("true")

      yield* Effect.sync(() => {
        laidOut(200, 100, 600)
        fireEvent.scroll(viewport())
      })
      yield* Testing.eventually(() => expect(shown("Pinned")).toBe("false"))
      scrolledTo.mockClear()
      yield* grown(200, 900)
      yield* Effect.sleep("20 millis")
      expect(scrolledTo).not.toHaveBeenCalledWith(800)
      yield* Effect.sync(() => {
        laidOut(400, 100, 900)
        fireEvent.scroll(viewport())
      })
      yield* Effect.sleep("20 millis")
      expect(shown("Pinned")).toBe("false")

      yield* Effect.sync(() => {
        laidOut(800, 100, 900)
        fireEvent.scroll(viewport())
      })
      yield* Testing.eventually(() => expect(shown("Pinned")).toBe("true"))

      const thumb = screen.getByLabelText("Thumb")
      yield* Effect.sync(() => fireEvent.pointerDown(thumb, { clientY: 50 }))
      yield* Effect.sync(() => fireEvent.pointerMove(thumb, { clientY: 10 }))
      yield* Testing.eventually(() => expect(shown("Pinned")).toBe("false"))
      yield* Effect.sync(() => fireEvent.pointerMove(thumb, { clientY: 200 }))
      yield* Testing.eventually(() => expect(shown("Pinned")).toBe("true"))
      yield* Effect.sync(() => fireEvent.pointerMove(thumb, { clientY: 10 }))
      yield* Effect.sync(() => fireEvent.pointerUp(thumb))
      yield* Testing.eventually(() => expect(shown("Pinned")).toBe("false"))

      yield* Testing.click("button", "Latest")
      yield* Testing.eventually(() =>
        expect([shown("Pinned"), scrolledTo.mock.lastCall?.[0]]).toEqual(["true", 800]),
      )
    }),
  )

  it.live("leaves the pin alone when it does not stick, or a drag is across", () =>
    Effect.gen(function* () {
      yield* mounted({ type: "always" }, 400)

      yield* scroll(300)
      expect(shown("Pinned")).toBe("false")
      const across = screen.getByLabelText("Across")
      yield* Effect.sync(() => fireEvent.pointerDown(across, { clientX: 0 }))
      yield* Effect.sync(() => fireEvent.pointerMove(across, { clientX: 21 }))
      yield* Effect.sync(() => fireEvent.pointerUp(across))
      expect(shown("Pinned")).toBe("false")
    }),
  )
})
