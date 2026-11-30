import { describe, expect, it, vi } from "@effect/vitest"
import { Effect, Layer } from "effect"
import { Component, Renderer, Server } from "spar"
import { make, vars } from "../src/index.ts"
import type { Core } from "../src/index.ts"

type Style = ReadonlyArray<string>

const insert = vi.fn<Core<Style>["Sheet"]["insert"]>()

const core: Core<Style> = {
  Style: {
    mergeAll: (styles) => [...styles].flat(),
    use: (style) => style.join(" "),
  },
  Sheet: {
    insert,
    styleTag: (html, options) =>
      `<style data-pleat${options?.nonce === undefined ? "" : ` nonce="${options.nonce}"`}>${html ?? "every rule"}</style>`,
  },
}

const { css, styleTag, layer } = make(core)

const Card = Component.make({}, function Card() {
  return (
    <p class={css(["pad"], false, ["wide"])} style={vars({ name: "--tone", value: "red" })}>
      Card
    </p>
  )
})

describe("Pleat in Spar", () => {
  it("merges styles left to right into one class, and skips falsy ones", () => {
    expect(css(["pad"], null, ["wide"], undefined, false)).toBe("pad wide")
    expect(css()).toBe("")
  })

  it("gives variable bindings as a style", () => {
    expect(vars({ name: "--tone", value: "red" }, { name: "--gap", value: "4px" })).toEqual({
      "--tone": "red",
      "--gap": "4px",
    })
  })

  it("gives the style tag of a rendered page, or of every rule", () => {
    expect(styleTag({ html: "<p></p>" }, { nonce: "n" })).toBe(
      '<style data-pleat nonce="n"><p></p></style>',
    )
    expect(styleTag()).toBe("<style data-pleat>every rule</style>")
  })

  it.effect("mounts the sheet when its layer is built", () =>
    Effect.gen(function* () {
      yield* Effect.scoped(Layer.build(layer))

      expect(insert).toHaveBeenCalledExactlyOnceWith([])
    }),
  )

  it.live("goes where any class and style go, and into the head of a server's page", () =>
    Effect.gen(function* () {
      const rendered = yield* Server.render(Card, { layer: Renderer.html })

      expect(rendered.html).toContain('class="pad wide"')
      expect(rendered.html).toContain("--tone")
      expect(styleTag(rendered)).toContain('class="pad wide"')
    }),
  )
})
