import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Effect } from "effect"
import * as Testing from "spar/testing"
import { dragOf, judged } from "../src/headless/FileDrop.ts"
import { Drop } from "./DropKit.tsx"

const file = (name: string, type: string, bytes = 1) =>
  new File(["x".repeat(bytes)], name, { type })

const zone = () => screen.getByText("Docs").closest("label") ?? document.body

const send = (type: string, transfer: object) =>
  Effect.sync(() => {
    const event = new Event(type, { bubbles: true, cancelable: true })

    Object.defineProperty(event, "dataTransfer", { value: transfer })
    zone().dispatchEvent(event)

    return event.defaultPrevented
  })

const item = (type: string) => ({ kind: "file", type })

const shown = (label: string) => screen.getByLabelText(label).textContent

const rules = { accept: "image/*", several: true, maxSize: 4, maxFiles: 2 }

describe("judging files", () => {
  it("refuses with every reason that applies, and too many refuses them all", () => {
    const small = file("a.png", "image/png")
    const big = file("b.png", "image/png", 9)
    const text = file("c.txt", "text/plain")

    expect(judged(rules, [small, big])).toEqual({
      taken: [small],
      refused: [{ file: big, reasons: ["size"] }],
    })
    expect(judged(rules, [small, text, big]).refused.map(({ reasons }) => reasons)).toEqual([
      ["count"],
      ["type", "count"],
      ["size", "count"],
    ])
    expect(judged({ accept: "", several: false }, [small, big]).taken).toEqual([small])
  })

  it("judges a drag by type and count only, letting through what it cannot know", () => {
    expect(dragOf(rules, [item("image/png")])).toBe("accept")
    expect(dragOf(rules, [item("text/plain")])).toBe("reject")
    expect(dragOf(rules, [item("image/png"), item("image/png"), item("image/png")])).toBe("reject")
    expect(dragOf(rules, [item(""), { kind: "string", type: "text/plain" }])).toBe("accept")
    expect(dragOf({ ...rules, accept: ".pdf" }, [item("text/plain")])).toBe("accept")
  })
})

describe("a headless file drop", () => {
  it.live("shows a refusal while dragging, and hands refused files over with reasons", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Drop({}))
      yield* Testing.eventually(() => expect(shown("Drag")).toBe("idle"))

      expect(yield* send("dragover", { items: [item("text/plain")] })).toBe(true)
      yield* Testing.eventually(() => expect(shown("Drag")).toBe("reject"))
      expect(zone().hasAttribute("data-reject")).toBe(true)
      yield* send("dragover", { items: [item("image/png")] })
      yield* Testing.eventually(() => expect(zone().hasAttribute("data-accept")).toBe(true))

      yield* send("drop", { files: [file("a.png", "image/png"), file("b.png", "image/png", 9)] })
      yield* Testing.eventually(() =>
        expect([shown("Given"), shown("Refused"), shown("Drag")]).toEqual([
          "a.png",
          "b.png:size",
          "idle",
        ]),
      )
      expect(shown("Problem")).toBe("Not accepted: b.png")
    }),
  )

  it.live("ignores drags and holds back the label's press when told, or when disabled", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Drop({ drag: false, click: false, keyboard: false, quiet: true }))

      const input = screen.getByLabelText("Docs")

      expect(yield* send("dragover", { items: [item("image/png")] })).toBe(false)
      expect(shown("Drag")).toBe("idle")
      expect(yield* send("drop", { files: [file("a.png", "image/png")] })).toBe(true)
      expect(fireEvent.click(zone())).toBe(false)
      expect([input.tabIndex, Reflect.get(input, "disabled")]).toEqual([-1, false])

      Object.defineProperty(input, "files", { value: [file("c.txt", "text/plain")] })
      fireEvent.change(input)
      yield* Testing.eventually(() => expect(shown("Problem")).toBe("Not accepted: c.txt"))
      expect(shown("Refused")).toBe("")
    }),
  )

  it.live("turns everything off when disabled", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Drop({ disabled: true }))

      const input = screen.getByLabelText("Docs")

      expect([zone().hasAttribute("data-disabled"), Reflect.get(input, "disabled")]).toEqual([
        true,
        true,
      ])
      expect(input.tabIndex).toBe(0)
      expect(yield* send("dragover", { items: [item("image/png")] })).toBe(false)
      expect(fireEvent.click(zone())).toBe(false)
    }),
  )
})
