import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const src = join(import.meta.dirname, "../src")

const renderCore = readdirSync(join(src, "render"), { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".ts"))
  .map((file) => join("render", file))

const importsOf = (file: string): ReadonlyArray<string> =>
  [...readFileSync(join(src, file), "utf8").matchAll(/from "(\.[^"]+)"/g)].map((found) =>
    join(file, "..", found[1] ?? ""),
  )

describe("the render core", () => {
  it("is all of src/render", () => {
    expect(renderCore.length).toBeGreaterThan(39)
  })

  it.each(renderCore)("%s imports nothing of stores, UI state, queries or the router", (file) => {
    expect(importsOf(file).filter((imported) => !imported.startsWith("render/"))).toEqual([])
  })
})
