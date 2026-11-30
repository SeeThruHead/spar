# The render core

Spar is two layers. The render core, `spar/render`, draws. It has no opinion about where your data
lives. Stores, UI state and queries are the second layer, in `spar`, and are built on the core's
public API. This page is the core on its own; [When you need a store](when-you-need-a-store.md) says
when to go further.

Every example below is copied from code in this repo that is type-checked and tested.

## Set it up

JSX is the same in both layers: `"jsx": "react-jsx"` and `"jsxImportSource": "spar"` in
`tsconfig.json`. In `vite.config.ts` use `sparRender` from `spar/transform/vite`. It checks JSX and
names components, as `sparJsx` does, without the second layer's rule that state lives in a store.

## A component is an Effect of its view

It is a function that returns an Effect, made and named with `Effect.fn`. The Effect builds what the
view needs, and the pure view comes last, in `Effect.map`:

<<< packages/spar/test/renderGuide.tsx#counting

<<< packages/spar/test/renderGuide.tsx#RefCounter

The Effect and the view run once. `Reactive.fromRef` makes a ref something a view can show, and when
it changes only the text that shows it is written. `SubscriptionRef.update(...)` is a value until the
click runs it.

With props, it takes them as an argument:

<<< packages/spar/test/renderGuide.tsx#Labelled

A component is written as a tag. With nothing to build, use `Effect.sync(() => <jsx />)`:

<<< packages/spar/test/renderGuide.tsx#Fruit

JSX given to `Effect.succeed` is made before that Effect runs, so the build refuses it.

A plain arrow, `() => Effect.map(...)`, works as a tag too, but Effect's `lazy-effect` lint refuses
an exported one with no arguments. `Effect.fn` passes it, and gives the component a span.

## A reducer

Offer messages to a `Queue` and fold them with a Stream:

<<< packages/spar/test/renderGuide.tsx#update

<<< packages/spar/test/renderGuide.tsx#reducing

<<< packages/spar/test/renderGuide.tsx#ReducerCounter

## Atoms

<<< packages/spar/test/renderGuide.tsx#following

<<< packages/spar/test/renderGuide.tsx#AtomCounter

## A store you bring

A store is an Effect service. Define it once and give it with a Layer. It lives outside rendering,
any component asks for it, and the layout between them knows nothing about it:

<<< packages/spar/test/renderGuide.tsx#Counts

<<< packages/spar/test/renderGuide.tsx#Total

<<< packages/spar/test/renderGuide.tsx#Add

<<< packages/spar/test/renderGuide.tsx#Page

`View.provide` gives a part of the page a store of its own, for as long as it is mounted:

<<< packages/spar/test/renderGuide.tsx#OwnPage

## Data that takes time

A fetch is an Effect the component yields, and its failure is in the component's type until
something handles it. A component that can still fail cannot be written as a tag.

<<< packages/spar/test/renderGuide.tsx#reading

<<< packages/spar/test/renderGuide.tsx#FetchedOrOffline

`Effect.catchTag` covers what fails while the component is built. Work that runs later, such as
polling, handles its own failures:

<<< packages/spar/test/renderGuide.tsx#polling

What a user types reaches an Effect the same way: a handler that takes the event and returns one.

<<< packages/spar/test/renderGuide.tsx#Search

## Lists

<<< packages/spar/test/renderGuide.tsx#Names

A view draws a list with `.map` and a `key`, and chooses with a ternary or `&&`. `Reactive.mapBy` and
`Reactive.when` make the same in an Effect, as an element to place in the view.

## Mount it

<<< packages/spar/test/renderGuide.tsx#program

`mount` takes a component with no errors left and a layer for what it needs. What a child written as
a tag needs is not in its parent's type, because TypeScript gives every JSX expression one type, so
the build follows children to the layer given here and stops on a service nothing gives.

## What it does not do

Nothing in the core names a change. So on its own there is no log, no replay or rewind, no timeline
in the devtools, and no state sent from a server or kept on the device. Those need names and schemas
for changes, which is what the second layer adds.
