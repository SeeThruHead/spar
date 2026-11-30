import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const src = join(import.meta.dirname, "../src")

const read = (file: string): string => readFileSync(join(src, file), "utf8")

const exported = [...read("index.ts").matchAll(/^export \{ ([^}]+) \} from "\.\/(.+)"$/gm)].flatMap(
  ([, names = "", file = ""]) => names.split(", ").map((name) => ({ name, file })),
)

const definition = (name: string, file: string): string => {
  const source = read(file)
  const from = source.indexOf(`export const ${name} = `)
  const next = source.indexOf("\nexport const ", from + 1)

  return source.slice(from, next === -1 ? undefined : next)
}

describe("the kit's public components", () => {
  it.each(exported)("$name gives its props Schemas", ({ name, file }) => {
    expect(definition(name, file)).toMatch(/Props\.(of|view)\(/)
  })

  it("are all looked at", () => {
    expect(exported.map(({ name }) => name)).toContain("Button")
    expect(exported.length).toBeGreaterThan(30)
  })
})
