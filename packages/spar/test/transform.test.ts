import { describe, expect, it } from "vitest"
import { check, format } from "spar/transform/check"
import { sparRender as renderPlugin, sparJsx as vitePlugin } from "spar/transform/vite"

const mapped = `export const List = Component.make({}, function List({ items }) { return <ul>{items.map((item) => <li>{item}</li>)}</ul> })`

const clean = `export const Title = Component.make({}, function Title({ title }) { return <h1>{title}</h1> })`

describe("the JSX build check in a build", () => {
  it("prints each violation as file, line, column, rule and what to do instead", () => {
    expect(format(check("List.tsx", mapped))).toMatch(
      /^\[SPAR_JSX_OUTSIDE_VIEW\] JSX can only be the body of a view.*\n {2}at List\.tsx:1:\d+\n {2}fix: Give it its own view.*\n {2}see: LLMS\.md, section "SPAR_JSX_OUTSIDE_VIEW"$/,
    )
  })

  it("the Vite plugin stops the build on a view that breaks a rule", () => {
    expect(() => vitePlugin.transform(mapped, "/app/List.tsx")).toThrow("SPAR_JSX_OUTSIDE_VIEW")
  })

  it("the render core's Vite plugin checks JSX, and leaves where state lives to the app", () => {
    const held = `export const held = SubscriptionRef.make(0)`

    expect(() => renderPlugin.transform(mapped, "/app/src/List.tsx")).toThrow(
      "SPAR_JSX_OUTSIDE_VIEW",
    )
    expect(renderPlugin.transform(held, "/app/src/held.ts")).toBeNull()
    expect(() => vitePlugin.transform(held, "/app/src/held.ts")).toThrow("SPAR_STATE_OUTSIDE_STORE")
  })

  it("the Vite plugin names the components of a clean view file, and leaves the rest untouched", () => {
    expect(vitePlugin.transform(clean, "/app/Title.tsx?v=1")).toEqual({
      code: expect.stringContaining(`__sparNamed("Title", function Title(`),
      map: null,
    })
    expect(vitePlugin.transform("export const size = 1", "/app/size.tsx")).toBeNull()
    expect(vitePlugin.transform(mapped, "/app/notes.ts")).toBeNull()
    expect(vitePlugin.transform("export const Title = 1", "/app/styles.css")).toBeNull()
  })
})

const built = `export const Title = Component.make({}, function* Title() {\n  const store = yield* TitleStore\n  return { title: store.select.title }\n}, (props) => <h1>{props.title}</h1>)`

const elsewhere = `export const List = Component.make({}, function* List() {\n  return { items: [] }\n}, (props) => <ul>{props.items.map((item) => <li>{item}</li>)}</ul>)`

describe("the build check on a component with an Effect and a view", () => {
  it("accepts JSX as the view after the Effect", () => {
    expect(check("Title.tsx", built)).toEqual([])
  })

  it("still refuses JSX made in a hole of that view", () => {
    expect(check("List.tsx", elsewhere).map((violation) => violation.code)).toEqual([
      "SPAR_JSX_OUTSIDE_VIEW",
    ])
  })
})
