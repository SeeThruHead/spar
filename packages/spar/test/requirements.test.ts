import { describe, expect, it } from "vitest"
import { sparJsx, wholeProgram } from "../src/transform/vite.ts"
import { unprovided } from "../src/transform/requirements.ts"

const store = {
  file: "/app/src/Notes.ts",
  source: `export class NotesStore extends Store.Tag<NotesStore>()("app/Notes", {}) {}`,
}

const label = {
  file: "/app/src/Label.tsx",
  source: `
import { NotesStore } from "./Notes.ts"
const withNotes = Effect.fnUntraced(function* () {
  const router = yield* Router.Router
  return { router }
})
export const Label = Component.make({}, function* Label() {
  const notes = yield* NotesStore
  return { notes, ...(yield* withNotes()) }
}, (props) => <p />)
`,
}

const shell = (layer: string) => ({
  file: "/app/src/main.tsx",
  source: `
import { Label } from "./Label"
import { Missing } from "./elsewhere"
import { Folder } from "./Folder.tsx"
import Whole from "./Label.tsx"
import * as Everything from "./Label.tsx"
const Page = Component.make({}, (props) => <main><Label /><Label /><Missing /><Folder /></main>)
const Shell = Component.make({}, (props) => <div>{Router.outlet({ routes: [Router.on(home, Page)] })}</div>)
const layer = ${layer}
App.mount(Shell, { target: document.body, layer })
`,
})

const folder = {
  file: "/app/src/Folder.tsx",
  source: `export const Folder = Component.make({}, (props) => <ul><Folder /></ul>)`,
}

const messages = (layer: string) =>
  unprovided([store, label, folder, shell(layer)]).map((found) => [
    found.file,
    found.line,
    found.message.split(". ")[0],
  ])

const mounted = (call: string) =>
  unprovided([
    store,
    label,
    {
      file: "/app/src/main.tsx",
      source: `
import { Label } from "./Label.tsx"
const Page = Component.make({}, (props) => <main><Label /></main>)
${call}
`,
    },
  ]).length

const shipped = (how: string) =>
  unprovided([
    store,
    label,
    {
      file: "/app/src/main.tsx",
      source: `
import { Label } from "./Label.tsx"
const Panel = Component.make({}, (props) => <section><Label /></section>)
const Notes = NotesStore.${how}(Panel)
const Page = Component.make({}, (props) => <main><Notes /></main>)
App.mount(Page, { target: document.body, layer: Layer.empty })
`,
    },
  ]).map((found) => found.message.split(". ")[0])

const builtPage = (page: string, layer = "Layer.empty") =>
  unprovided([
    store,
    {
      file: "/app/src/main.tsx",
      source: `
import { NotesStore } from "./Notes.ts"
const notesLayer = Layer.succeed(NotesStore, {})
const Yielding = Effect.fn("Yielding")(function* (props) {
  return (yield* NotesStore).count
}, Effect.map((count) => <output>{count}</output>))
const Mapping = () => Effect.map(NotesStore, (notes) => <output>{notes.count}</output>)
const Reading = () => Effect.service(NotesStore).pipe(Effect.map((notes) => <i />))
const Provided = () => Effect.provide(Yielding({}), notesLayer)
const Serviced = () => Effect.provideService(Yielding({}), NotesStore, {})
const Framed = (props) => <section><Yielding /></section>
const Around = () => Effect.map(Yielding, (inner) => <b>{inner}</b>)
${page}
App.mount(Page, { target: document.body, layer: ${layer} })
`,
    },
  ]).map((found) => found.message.split(". ")[0])

const drawing = (tag: string) =>
  builtPage(`const Page = () => Effect.sync(() => <main><${tag} /></main>)`)

const named = (declared: string) =>
  builtPage(`${declared}\nconst Page = () => Effect.sync(() => <main><Elsewhere /></main>)`)

const ordersBeside = (body: string) =>
  named(
    `const Elsewhere = OrdersStore.with(Effect.fn("Elsewhere")(${body}, Effect.map(NotesView)))`,
  )

const inside = (expression: string) =>
  builtPage(
    `const Inside = () => Effect.sync(() => <i>{${expression}}</i>)\nconst Page = () => Effect.sync(() => <main><Inside /></main>)`,
  )

describe("what a component drawn inside another needs, checked at build time", () => {
  it("follows tags and pages across files, from the layer given to App.mount", () => {
    expect(messages("Layer.empty")).toEqual([
      ["/app/src/main.tsx", 7, "Label, drawn in Page, needs NotesStore, Router.Router"],
    ])
  })

  it("takes a service as provided when the layer names it, its namespace, or a value made from it", () => {
    expect(
      messages("Layer.mergeAll(NotesStore.layer(), Router.layerMemory('/'), config.extra)"),
    ).toEqual([])
    expect(
      messages(
        "Layer.mergeAll(Layer.succeed(NotesStore, {}), routes)\nconst routes = Router.Router.layerMemory('/')",
      ),
    ).toEqual([])
  })

  it("follows a layer made in another file", () => {
    const layers = {
      file: "/app/src/layers.ts",
      source: `export const appLayer = Layer.mergeAll(NotesStore.layer(), Router.layerMemory("/"))`,
    }
    const main = {
      file: "/app/src/main.tsx",
      source: `
import { Label } from "./Label.tsx"
import { appLayer } from "./layers.ts"
const Page = Component.make({}, (props) => <main><Label /></main>)
App.mount(Page, { target: document.body, layer: appLayer })
`,
    }

    expect(unprovided([store, label, layers, main])).toEqual([])
  })

  it("takes a store shipped beside a component as provided to everything drawn inside it", () => {
    const beside = {
      file: "/app/src/main.tsx",
      source: `
import { Label } from "./Label.tsx"
import { NotesStore } from "./Notes.ts"
const Panel = Component.make({}, (props) => <section><Label /></section>)
const Notes = NotesStore.with(Panel)
const Page = Component.make({}, (props) => <main><Notes /></main>)
App.hydrate(Page, { target: document.body, layer: Router.Router.layerBrowser })
`,
    }

    expect(unprovided([store, label, beside])).toEqual([])
  })

  it("reports each place once however many mounts reach it, and ignores calls it cannot read", () => {
    const twice = {
      file: "/app/src/server.tsx",
      source: `
import { Label } from "./Label.tsx"
const Page = Component.make({}, (props) => <main><Label /></main>)
Server.render(Page, { layer: Layer.empty })
Server.renderToString(Page, { layer: Layer.empty })
App.mount(Unknown, { layer: Layer.empty })
App.mount(Page)
`,
    }

    expect(unprovided([store, label, twice])).toHaveLength(1)

    const cycle = {
      file: "/app/src/cycle.tsx",
      source: `
const Ping = Component.make({}, (props) => <i><Pong /></i>)
const Pong = Component.make({}, (props) => <b><Ping /></b>)
App.mount(Ping, { target: document.body, layer: Layer.empty })
`,
    }

    expect(unprovided([cycle])).toEqual([])
  })

  it("reports where the child is drawn, by line and column, with its code and the fix", () => {
    const main = {
      file: "/app/src/main.tsx",
      source: `import { Label } from "./Label.tsx"
const Page = Component.make({}, (props) => <main><Label /></main>)
App.mount(Page, { target: document.body, layer: Layer.empty })
`,
    }
    const second = main.source.split("\n")[1] ?? ""

    expect(unprovided([store, label, main])).toEqual([
      {
        rule: "child-needs-a-service",
        code: "SPAR_CHILD_NEEDS_A_SERVICE",
        message: expect.stringContaining(
          "Label, drawn in Page, needs NotesStore, Router.Router. A component drawn inside another",
        ),
        file: "/app/src/main.tsx",
        line: 2,
        column: second.indexOf("<Label") + 2,
      },
    ])
  })

  it("reads every way to mount a page with a layer, and nothing else", () => {
    expect(
      [
        "App.mount",
        "App.hydrate",
        "Server.render",
        "Server.renderToString",
        "Server.renderToStream",
        "Server.renderInPieces",
        "mount",
      ].map((how) => mounted(`${how}(Page, { layer: Layer.empty })`)),
    ).toEqual([1, 1, 1, 1, 1, 1, 1])
    expect(
      [
        "Other.mount(Page, { layer: Layer.empty })",
        "App.start(Page, { layer: Layer.empty })",
        "start(Page, { layer: Layer.empty })",
        "App.mount(Page, options)",
        "App.mount(pages.Page, { layer: Layer.empty })",
      ].map(mounted),
    ).toEqual([0, 0, 0, 0, 0])
  })

  it("walks into a component a store is shipped beside, with .with or .beside", () => {
    expect(shipped("with")).toEqual(["Label, drawn in Panel, needs Router.Router"])
    expect(shipped("beside")).toEqual(["Label, drawn in Panel, needs Router.Router"])
    expect(shipped("wrap")).toEqual([])
  })

  it("reports each child once at its first place, and each different child", () => {
    const main = {
      file: "/app/src/main.tsx",
      source: `
import { Label } from "./Label.tsx"
const Lonely = Component.make({}, function* Noted() {
  return { notes: yield* NotesStore }
}, (props) => <i />)
const Page = Component.make({}, (props) => (
  <main>
    <Label />
    <Label />
    <Lonely />
  </main>
))
App.mount(Page, { target: document.body, layer: Layer.empty })
`,
    }

    expect(
      unprovided([store, label, main]).map((found) => [found.line, found.message.split(". ")[0]]),
    ).toEqual([
      [8, "Label, drawn in Page, needs NotesStore, Router.Router"],
      [10, "Lonely, drawn in Page, needs NotesStore"],
    ])
  })

  it("leaves the mounted component's own needs to the compiler, even when a child draws it again", () => {
    const cycle = {
      file: "/app/src/cycle.tsx",
      source: `
const Ping = Component.make({}, function* Noted() {
  return { notes: yield* NotesStore }
}, (props) => <i><Pong /></i>)
const Pong = Component.make({}, (props) => <b><Ping /></b>)
App.mount(Ping, { target: document.body, layer: Layer.empty })
`,
    }

    expect(unprovided([cycle])).toEqual([])
  })

  it("does not take a lowercase value as a child component", () => {
    const main = {
      file: "/app/src/main.tsx",
      source: `
const helper = Component.make({}, function* Noted() {
  return { notes: yield* NotesStore }
}, (props) => <i />)
const Page = Component.make({}, (props) => <main>{helper}</main>)
App.mount(Page, { target: document.body, layer: Layer.empty })
`,
    }

    expect(unprovided([main])).toEqual([])
  })

  it("follows a layer through files that import each other, and an import without its extension", () => {
    const main = {
      file: "/app/src/main.tsx",
      source: `
import { Label } from "./Label.tsx"
import { appLayer } from "./layers"
const Page = Component.make({}, (props) => <main><Label /></main>)
App.mount(Page, { target: document.body, layer: appLayer })
`,
    }
    const layers = {
      file: "/app/src/layers.ts",
      source: `
import { extra } from "./more.ts"
export const appLayer = Layer.merge(extra, NotesStore.layer())
`,
    }
    const more = {
      file: "/app/src/more.ts",
      source: `
import { appLayer } from "./layers.ts"
export const extra = Layer.merge(appLayer, Router.layerMemory("/"))
`,
    }

    expect(unprovided([store, label, main, layers, more])).toEqual([])
  })

  it("reads the needs of a component that is an Effect, written as a tag", () => {
    expect(drawing("Yielding")).toEqual(["Yielding, drawn in Page, needs NotesStore"])
    expect(drawing("Mapping")).toEqual(["Mapping, drawn in Page, needs NotesStore"])
    expect(drawing("Reading")).toEqual(["Reading, drawn in Page, needs NotesStore"])
  })

  it("keeps apart what two components of one file call by the same name", () => {
    const two = {
      file: "/app/src/main.tsx",
      source: `
const First = Component.make({}, function* First() {
  const store = yield* NotesStore
  return { notes: store.notes }
}, (props) => <i />)
const Second = Component.make({}, function* Second() {
  const store = yield* OrdersStore
  return { orders: store.orders }
}, (props) => <b />)
const OwnFirst = NotesStore.with(First)
const OwnSecond = OrdersStore.with(Second)
const Third = Effect.fn("Third")(function* () {
  const store = yield* PricesStore
  return store.prices
}, Effect.map((prices) => <u />))
const OwnThird = PricesStore.with(Third)
const Page = Component.make({}, (props) => <main><OwnFirst /><OwnSecond /><OwnThird /></main>)
App.mount(Page, { target: document.body, layer: Layer.empty })
`,
    }

    expect(unprovided([two])).toEqual([])
  })

  it("reads an Effect component written inside what puts a store beside it", () => {
    expect(ordersBeside("function* () { return yield* NotesStore }")).toEqual([
      "Elsewhere, drawn in Page, needs NotesStore",
    ])
    expect(ordersBeside("function* () { return yield* OrdersStore }")).toEqual([])
    expect(ordersBeside("function* () { return {} }")).toEqual([])
    expect(
      ordersBeside("function* () { return yield* Effect.provide(NotesStore, NotesStore.layer) }"),
    ).toEqual([])
    expect(
      named(
        `const Elsewhere = pipe(Effect.fn("Elsewhere")(function* () { return yield* NotesStore }, Effect.map(NotesView)), View.portal)`,
      ),
    ).toEqual(["Elsewhere, drawn in Page, needs NotesStore"])
  })

  it("walks through a plain view, and does not take a component that is mapped as a service", () => {
    expect(drawing("Framed")).toEqual(["Yielding, drawn in Framed, needs NotesStore"])
    expect(drawing("Around")).toEqual(["Yielding, drawn in Around, needs NotesStore"])
  })

  it("reads a component whose view is written elsewhere, however its Effect is made", () => {
    const needs = ["Elsewhere, drawn in Page, needs NotesStore"]

    expect(named("const Elsewhere = () => Effect.map(NotesStore, NotesView)")).toEqual(needs)
    expect(named("const Elsewhere = () => Effect.flatMap(NotesStore, drawnNotes)")).toEqual(needs)
    expect(
      named(`const Elsewhere = Effect.fn("Elsewhere")(() => NotesStore, Effect.map(NotesView))`),
    ).toEqual(needs)
    expect(
      named(`const Elsewhere = Effect.fn("Elsewhere")(() => building, Effect.map(NotesView))`),
    ).toEqual([])
    expect(
      named(`const Elsewhere = Effect.fn("Elsewhere")(() => Yielding, Effect.map(NotesView))`),
    ).toEqual(["Yielding, drawn in Elsewhere, needs NotesStore"])
    expect(
      named(`const Elsewhere = Effect.gen("Elsewhere")(() => NotesStore, Effect.map(NotesView))`),
    ).toEqual([])
    expect(
      named(
        `const Elsewhere = Effect.fn("Elsewhere")(function* () { return yield* NotesStore }, Effect.map(NotesView))`,
      ),
    ).toEqual(needs)
    expect(
      named(
        "const Elsewhere = Component.make({}, function* Elsewhere() { return { notes: yield* NotesStore } }, NotesView)",
      ),
    ).toEqual(needs)
    expect(
      named(
        "const Elsewhere = Other.make({}, function* Elsewhere() { return { notes: yield* NotesStore } }, NotesView)",
      ),
    ).toEqual([])
    expect(
      named(
        "const Elsewhere = Component.other({}, function* Elsewhere() { return { notes: yield* NotesStore } }, NotesView)",
      ),
    ).toEqual([])
    expect(named("const Elsewhere = () => <>{Yielding}</>")).toEqual([
      "Yielding, drawn in Elsewhere, needs NotesStore",
    ])
  })

  it("takes only Effect's own map and provide as reading or giving a service", () => {
    expect(inside("Effect.map(building, shown)")).toEqual([])
    expect(inside("Other.map(NotesStore, shown)")).toEqual([])
    expect(inside("Effect.log(NotesStore)")).toEqual([])
    expect(inside("Effect.map(NotesStore, shown)")).toEqual([
      "Inside, drawn in Page, needs NotesStore",
    ])
    expect(inside("Other.provide(Yielding({}), notesLayer)")).toEqual([
      "Yielding, drawn in Inside, needs NotesStore",
    ])
    expect(inside("Effect.tap(Yielding({}), notesLayer)")).toEqual([
      "Yielding, drawn in Inside, needs NotesStore",
    ])
    expect(inside("Effect.provideServiceEffect(Yielding({}), NotesStore, made)")).toEqual([])
  })

  it("takes what an Effect provides as given to it and to everything drawn inside it", () => {
    expect(builtPage(`const Page = () => Effect.sync(() => <main><Provided /></main>)`)).toEqual([])
    expect(builtPage(`const Page = () => Effect.sync(() => <main><Serviced /></main>)`)).toEqual([])
    expect(
      builtPage(
        `const Inner = () => Effect.sync(() => <i><Yielding /></i>)\nconst Page = () => Effect.provide(Effect.sync(() => <main><Inner /></main>), notesLayer)`,
      ),
    ).toEqual([])
    expect(
      builtPage(
        `const Page = () => Effect.sync(() => <main><Yielding /></main>)`,
        "NotesStore.layer()",
      ),
    ).toEqual([])
  })

  it("does not take a Layer or a lowercase Effect as a component", () => {
    expect(
      builtPage(
        `const Live = Layer.effect(Other, Effect.gen(function* () { yield* NotesStore }))\nconst reading = Effect.map(NotesStore, (notes) => notes)\nconst Page = () => Effect.sync(() => <main>{Live}{reading}</main>)`,
      ),
    ).toEqual([])
  })

  it("fails a Vite build that draws such a child, and passes one that provides it", () => {
    const proof = `${process.cwd()}/../../apps/demo/forbidden/child-needs-a-service.tsx?v=1`

    expect(wholeProgram([])).toBe("")
    expect(sparJsx.buildEnd.call({ getModuleIds: () => ["/app/styles.css"] })).toBeUndefined()
    expect(wholeProgram([proof])).toContain("[SPAR_CHILD_NEEDS_A_SERVICE]")
    expect(() => sparJsx.buildEnd.call({ getModuleIds: () => [proof] })).toThrow(
      "SPAR_CHILD_NEEDS_A_SERVICE",
    )
  })
})
