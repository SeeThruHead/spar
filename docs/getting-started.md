# Getting started

Spar apps are Bun and Effect v4 projects. Every example below is copied from code in this repo when
the docs are built, and that code is type-checked and tested in CI; the file is named under each one.

## Two layers

| Layer       | Import from   | What is in it                                                                                                                                   |
| ----------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Render core | `spar/render` | Components, views, reactive values, events, lists, handles, overlays, `mount`. No opinion about where data lives.                               |
| Spar        | `spar`        | All of that, with `Store`, `UiState`, `Query`, `Form`, `Outbox`, `State`, `Tabs`, `Backend`, `Router`, `App`, `Server` and the devtools on top. |

This page uses `spar`. For the core alone, with a ref, a reducer, atoms or a store of your own, read
[The render core](render-core.md). [When you need a store](when-you-need-a-store.md) says which to
pick.

## Set up a project

In `tsconfig.json`, point JSX at Spar: `"jsx": "react-jsx"` and `"jsxImportSource": "spar"` under
`compilerOptions` (this repo sets them once, in `tsconfig.base.json`).

In `vite.config.ts`, add the build check and the same JSX setting:

<<< apps/stories/vite.config.ts

For `Bun.build` use `spar/transform/bun`, as `apps/demo/scripts/build.ts` does.

The build writes where each component is (`src/Cart.tsx:12:20`, never an absolute path) beside its
name, in production too, so a crash report can say it. `sparJsxWith({ locations: false })`, from either
module, leaves the locations out.

A server that Bun runs from source has no build, so give it the same step as a preload, in the
`bunfig.toml` beside it. The components it draws then have the names they have in the browser:

<<< apps/ssr/bunfig.toml

## A store

App state lives in stores. A store is a Schema for its state, an initial state, pure actions
with a Schema for each payload, and named selectors with a Schema for what each gives.

<<< apps/demo/src/counter/CounterStore.ts

## A component

A component is a function that returns an Effect, made and named with `Effect.fn`. The Effect is a
generator: it yields a store, UI state, a query or any Effect of your own, and returns the props for
the view. The view comes last, in `Effect.map`, and is a plain function of those props. `View.of` lets
it be given values that change and read them as plain values.

<<< apps/demo/src/counter/Counter.tsx

The Effect and the view run once, when the component mounts. The build follows what each expression
in the markup reads, so a change updates the one text node or attribute it is in; nothing runs again.
`{open ? <Panel /> : <p>Closed</p>}` and `{items.map((item) => <li key={item.id}>{item.name}</li>)}` are
written as in any JSX library. The component is named
`Counter` in the devtools and the trace, as `Effect.fn` says. What the Effect needs and how it
can fail are in the component's type, read from what it yields.

A component that takes props from its parent takes them as its argument, and its parent writes it
in JSX like any element. `Props.of` gives each a Schema, so the inspector can show them all:

<<< packages/spar/test/components.tsx#Dropdown

<<< packages/spar/test/components.tsx#Toolbar

Shared behaviour is a plain Effect that returns props, yielded and spread wherever it is wanted:

<<< packages/spar/test/components.tsx#hovering

<<< packages/spar/test/components.tsx#Avatar

A component with nothing to build is only its view:
`const Title = ({ title }: { readonly title: string }) => <h1>{title}</h1>`. As a tag it takes a title, or
a `Reactive` of one, and follows it.

## Mount it

<<< packages/spar/test/gettingStarted.test.tsx#program

Run it with `Effect.runFork(program)`. A store's layer needs nothing from you: `App.mount` provides
the one state its slot lives in. Leave the layer out and it does not compile. `App.mount` only
accepts a component with no errors left and a layer that provides everything it needs. What a child
written in JSX needs is not in its parent's type, because TypeScript gives every JSX expression the
same type, so the Vite plugin checks it when you build: a child needing a service the mount's layer
does not provide stops the build.

## Test it

<<< packages/spar/test/gettingStarted.test.tsx#theCounterCounts

`it.live("the counter counts", () => theCounterCounts)` runs it with `@effect/vitest`.

## Where to go next

- [Principles](principles.md) for the rules and what each one rules out.
- [The render core](render-core.md) for the part that draws, on its own.
- [API](api.md) for lists, conditionals, UI state, forms, routing, overlays and the outbox.
- `apps/sidebar` for a whole app.
