import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const src = join(import.meta.dirname, "../src")

const renderCore: ReadonlyArray<string> = [
  "Component.ts",
  "Events.ts",
  "Handle.ts",
  "Markup.ts",
  "Overlay.ts",
  "Reactive.ts",
  "Renderer.ts",
  "Timeline.ts",
  "View.ts",
  "jsx-runtime.ts",
  "named.ts",
  "internal/action.ts",
  "internal/actionScope.ts",
  "internal/cell.ts",
  "internal/component.ts",
  "internal/context.ts",
  "internal/crash.ts",
  "internal/dom.ts",
  "internal/drawing.ts",
  "internal/element.ts",
  "internal/frame.ts",
  "internal/handle.ts",
  "internal/html.ts",
  "internal/inspect.ts",
  "internal/listen.ts",
  "internal/mounting.ts",
  "internal/notice.ts",
  "internal/order.ts",
  "internal/placed.ts",
  "internal/props.ts",
  "internal/reactive.ts",
  "internal/render.ts",
  "internal/rendererIn.ts",
  "internal/rows.ts",
  "internal/said.ts",
  "internal/server.ts",
  "internal/soon.ts",
  "internal/viewParts.ts",
  "internal/viewScope.ts",
]

const importsOf = (file: string): ReadonlyArray<string> =>
  [...readFileSync(join(src, file), "utf8").matchAll(/from "(\.[^"]+)"/g)].map((found) =>
    join(file, "..", found[1] ?? ""),
  )

describe("the render core", () => {
  it.each(renderCore)("%s imports nothing of stores, UI state, queries or the router", (file) => {
    expect(importsOf(file).filter((imported) => !renderCore.includes(imported))).toEqual([])
  })
})
