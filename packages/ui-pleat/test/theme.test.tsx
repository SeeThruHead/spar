import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "@effect/vitest"
import { Theme } from "@pleat/core"
import { dark, light, tokens } from "../src/index.ts"

const styles = readFileSync(join(import.meta.dirname, "../../ui/src/styles.css"), "utf8")

const variables = (selector: string): ReadonlyMap<string, string> => {
  const from = styles.indexOf(`${selector} {`)
  const block = styles.slice(from, styles.indexOf("\n}", from))

  return new Map(
    [...block.matchAll(/--spar-([a-z-]+):\s*([^;]+);/g)].map(([, name = "", value = ""]) => [
      name,
      value.replaceAll(/\s+/g, " ").trim(),
    ]),
  )
}

const kitNames: Readonly<Record<string, string>> = {
  "radius.control": "radius",
  "space.gap": "gap",
  "shadow.overlay": "shadow",
}

const kebab = (name: string): string =>
  name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

const names = Object.entries(tokens).flatMap(([group, all]) =>
  Object.keys(all).map((name) => `${group}.${name}`),
)

const valuesOf = (theme: Theme.Theme): ReadonlyMap<string, string> =>
  new Map(Theme.bindings(theme).map(({ name, value }) => [name.replace(/^--/, ""), String(value)]))

const ofKit = (name: string): string => kitNames[name] ?? kebab(name.replace(/^color\./, ""))

const agrees = (theme: Theme.Theme, selector: string): ReadonlyArray<string> => {
  const own = valuesOf(theme)
  const kit = new Map([...variables(":root"), ...variables(selector)])

  return names.flatMap((name) => {
    const ours = own.get(name.replace(".", "-")) ?? own.get(kebab(name.replace(".", "-")))
    const theirs = kit.get(ofKit(name))

    return ours !== undefined && ours === theirs ? [] : [`${name}: ${ours} and ${theirs}`]
  })
}

describe("the themes", () => {
  it("have the kit's own value for every token, light and dark", () => {
    expect(names.length).toBeGreaterThan(15)
    expect(agrees(light, ":root")).toEqual([])
    expect(agrees(dark, ':root[data-theme="dark"]')).toEqual([])
  })
})
