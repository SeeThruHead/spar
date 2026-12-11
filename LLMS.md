# Spar, for agents

This file is everything an agent needs to write a Spar app. It is put together by
`bun run llms` from this guide, the principles, the API reference, the recipes and the source of
the showcase app, so the examples are code that is built and tested, not sketches. When this file
and the code disagree, the code is right and this file is stale: run `bun run llms`.

## What Spar is

Spar is a UI framework for people who are all in on Effect. It is not general purpose and does
not try to be. A Spar app is an Effect program front to back: components are Effects, state lives
in Schema-described stores, the backend is an Effect RPC group, and one trace follows a click
from the page through the backend and back. The framework sees every state change and every
backend call, logs each one, and shows them in devtools that people use in the page and agents
use over MCP or from a shell.

If a thing can be done two ways, Spar picks one and refuses the other, at compile time or at
build time. Do not look for the escape hatch. There is not meant to be one.

Spar is two layers. `spar/render` draws: components, views, reactive values, events, `mount`, with
no opinion about where data lives. `spar` is that with stores, UI state, queries, forms, the outbox,
the router, `App`, `Server` and the devtools on top. Write an app on `spar` unless you are told to
bring your own data flow; the rules below are for `spar`. "The render core" and "When you need a
store" cover the other.

## Read this first

"Routes, data and no waterfalls", the part right after this guide, is the one way to load data:
declare a query, ask for it in the component that needs it, pass values down as reactive props.
Never fetch in a component's Effect and never wait there.

Two rules that break the build most often:

1. A UI write (`UiState.set`, `UiState.update`) is not an Effect, so `Effect.all`, `Effect.andThen`,
   `Effect.tap` and `Effect.forEach` do not take it (`TS2739: Type 'UiWrite' is missing the
   following properties from type 'Effect'`). Yield it inside `Effect.gen`, or give a handler a
   list of actions: `onReset: [UiState.set(name, ""), UiState.set(open, false)]`.
2. A handler (an event prop, an action for `Events.onWindow`) takes an `Effect<void>` with no
   error and no requirement, a UI write, or a list of them. A store command
   (`store.commands.added(payload)`) already fits.
   Something that fails or needs a service gets handled first: `Effect.catch`, or provide it.
   When what to run depends on a value, return the action from an Effect instead of yielding it:
   an action (a callback prop's result, a list) cannot be yielded, and Spar runs what you return.
   `onEnter: Effect.gen(function* () { const now = yield* palette.get; return onRun(now.active) })`.
   Returning nothing runs nothing.

## The shape of an app

```
src/
  api.ts            the RPC contract shared with the backend: groups, payloads, errors
  routes.ts         Router.route(path, Schema) values
  SomeStore.ts      Store.Tag: state Schema, actions, selectors
  Some.tsx          components: Effect.fn("Some")(function* () { ... }, Effect.map(View.of((props) => <jsx />)))
  main.ts           App.mount with the layers
  server/           what runs on the server, or stands in for it
server/             the backend's handlers
```

A component is `Effect.fn("Name")(generator, Effect.map(View.of(view)))`. The generator takes the parent's props
as its one argument, yields stores, UI state, queries and Effects of your own, and returns the props
for the view. The view comes last, gets what the generator returned and nothing else (return a
parent's prop the view draws), and only draws. The view never runs an Effect; the generator returns
data and handlers, not markup. Child components are written in JSX inside the view. The view runs
once and reads its props as plain values in its JSX; the build follows them. `View.of` is only for
handing a view to `Effect.map`: a function used as a tag needs nothing around it. Behaviour shared
between components is a plain Effect that returns props, yielded and spread:
`return { ...(yield* hovering), title }`.

Name it in `Effect.fn`, with the constant's name: the devtools, the trace and the UI tree use that
name, and the build refuses a component without one. A server that Bun runs from source needs
`preload = ["spar/transform/preload"]` in its `bunfig.toml`, so names are set there too.

Three other errors to avoid:

- In a `.tsx` file a generic arrow is read as a JSX tag: write `<A,>(item: A) => ...` with the
  comma, or use a `function`.
- `exactOptionalPropertyTypes` is on: never pass `undefined` to an optional prop or attribute.
  Leave it out (`{...(title === undefined ? {} : { title })}`) or give a value (`title ?? ""`).
- A generator that yields nothing is refused by the lint (`require-yield`). A component with
  nothing to build is only its view: `const Name = (props: { readonly title: string }) => <jsx />`.

## The one way to do each thing

| You want to                               | Do this                                                                                                                                                    | Not this                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Make a component                          | `Effect.fn("Name")(function* (props) { ... return { ... } }, Effect.map(View.of((props) => <jsx />)))` in a `.tsx` file                                    | JSX made in the generator; an Effect with no name                        |
| Draw something with nothing to build      | A plain function of its props that returns JSX, named by its constant                                                                                      | An Effect that yields nothing                                            |
| Take props from the parent                | The generator's argument, with its type written: `function* ({ label }: { readonly label: string })`; `Props.of({ ... })` as a last step for the inspector | Untyped props                                                            |
| Read a store                              | `const store = yield* TheStore`, then return `store.select.count` and `store.commands.added()`                                                             | Reading a store inside the view                                          |
| Hold state only the screen cares about    | `yield* UiState.make(name, Schema, initial)`                                                                                                               | `Ref`, `SubscriptionRef`, `let`, a module variable                       |
| Add a behaviour of your own               | A plain Effect that returns props, yielded and spread: `...(yield* hovering)`                                                                              | Copying the same lines into every component                              |
| Use a child component                     | Write it in JSX in the view: `<Dropdown label="Sort" onPick={pick} />`                                                                                     | Passing elements down as props                                           |
| Hold data the app cares about             | A `Store.Tag` with actions and selectors                                                                                                                   | UI state seeded from a store, a service with a Ref                       |
| Put a store where one component uses it   | `SomeStore.with(Component)`, then mount the result                                                                                                         | Wiring a layer at the root for a store one screen owns                   |
| Share a store across the app              | `SomeStore.layer` in the layers given to `App.mount`                                                                                                       | A global                                                                 |
| Change app state                          | `store.commands.<action>(payload)`                                                                                                                         | Writing to state anywhere else                                           |
| Change UI state                           | `UiState.set` or `UiState.update` in a handler                                                                                                             | Writing UI state from a command, a stream or a service                   |
| Show a value that changes                 | Type the prop as the value and read it in the JSX: `{count + 1}`; return `UiState.value(open)` for UI state                                                | `Reactive.map` made only for the view                                    |
| Show a list                               | `{items.map((item) => <li key={item.id}>{item.name}</li>)}` in the view; a component row takes `<Row key={item.id} item={View.live(item)} />`              | No `key`, the index, or statements in the row                            |
| Show a tree (a component inside itself)   | `const Row: View.Mountable<Props> = Effect.fn("Row")(...)`, with `Reactive.mapBy(key, Row, ...)` inside, a `Schema.suspend` Schema                         | Flattening the tree by hand; leaving the type off                        |
| Show one thing or another                 | `{open ? <Panel /> : null}` or `{open && <Panel />}` in the view                                                                                           | `\|\|`, or JSX inside another call                                       |
| Load data from the server                 | A `Query.Tag`, and `yield* TheQuery.ask(input)` in the component that needs it                                                                             | Fetching in a component and passing the result down                      |
| Use loaded data in an action              | An Effect that reads `TheQuery.read(input)` and then sends a command with the result                                                                       | Props or arguments that carry server data                                |
| Stop a second run while one is going      | A `Store.task` that lists itself in `refuses`                                                                                                              | Disabling the button and hoping nothing else starts it                   |
| Run a flow with a wait in it              | A `Store.task`: `run` does the wait or the call, `finish` changes the state with what it returned                                                          | Two commands (start, finish), a lock, a flag in the state or in UI state |
| Call your backend                         | `Backend.rpc(Group, url)` and call the client                                                                                                              | `fetch`, axios, tRPC, a hand-rolled client                               |
| Call someone else's HTTP API              | An Effect `HttpClient` call, or an HttpApi client, with `Backend.layer` provided                                                                           | `fetch`, `FetchHttpClient.layer`                                         |
| Send something that must not be lost      | `Outbox.channel(name, schema, send)`: saved on the device, retried with an idempotency key                                                                 | Calling the server from a handler and hoping                             |
| Keep a store across a reload              | `SomeStore.layerSaved`, with a `KeyValueStore`; other tabs that save it are followed                                                                       | Writing to `localStorage` by hand                                        |
| Save a store under a key you were given   | `savedAs: "the-key"` in the store's definition, then `SomeStore.layerSaved`                                                                                | Copying the state to `localStorage` under that key yourself              |
| Handle a failure a component can have     | `View.recover(ErrorSchema, Fallback)`                                                                                                                      | `catchAll` that hides it; leaving it (compile error)                     |
| Show something while a component loads    | `View.pending(Loading)`                                                                                                                                    | A loading flag in UI state                                               |
| Navigate                                  | `Router.route(path, Schema)`, `router.link(route, params)`, `router.go(route, params)`                                                                     | `location.href`, string paths                                            |
| Build a form                              | `Form.make(Schema, initial)`, `form.field(name)`, `form.submit` or `form.submitThen`                                                                       | UI state for each input plus hand validation                             |
| React to a key press                      | `yield* Events.onWindow("keydown", (event) => (event.key === "Escape" ? close : []))`                                                                      | `addEventListener`                                                       |
| Run something while mounted               | `yield* Effect.forkScoped(effect)`; `Events.onWindow` / `onDocument` for listeners                                                                         | A module-level listener                                                  |
| Focus or measure an element               | `const input = yield* Handle.make`, returned as a prop and placed with `ref={input}`                                                                       | `document.querySelector`                                                 |
| Open a dialog, menu, popover or tooltip   | The ones in `@spar/ui`, or `View.portal` with `Overlay`                                                                                                    | A positioned div                                                         |
| Note something that happened, for the log | `Timeline.note(kind, name, detail)`                                                                                                                        | `console.log`                                                            |
| Test a store                              | Provide its layer and call commands in `it.effect`                                                                                                         | Mounting a page to test a reducer                                        |
| Test a component                          | `spar/testing`: `Testing.mount`, then find and click by role                                                                                               | Reaching into nodes by class name                                        |

## What is refused, and why

Compile errors (the proofs are the files in `apps/demo/forbidden`, each of which must fail to
compile):

- UI state, a store, a selector or route params without a Schema. What is saved, sent by a server and
  taken up by a page, or put in an address has a Schema, so it can be decoded there and the devtools
  and agents can read it as data. A component's props stay in the page, so their Schemas are optional:
  `Props.of({ ... })` as a last step, or `Props.view({ ... })(view)`.
- A component whose Effect needs a service nobody provided, or can fail with an error nobody
  recovers, mounted anyway. Needs and failures are settled at mount.
- A backend error from the shared contract that the component does not handle.
- A reducer returning an object literal with a literal-typed field needs its return type written
  (`(state: State): State => ...`), or TypeScript widens the literal and the action is rejected.
- UI state made in a service, written from a command, a stream or a service listener, or seeded
  from a store. UI state belongs to one component and changes only in its handlers.
- A component that can still fail, written as a JSX tag (`TS2604` / `TS2786`: "cannot be used as a
  JSX component"). Recover its error inside it with `View.recover`, or yield
  `Child.mount(props)` in the parent's generator. If its error type shows as `unknown`, look for
  the first error in that component instead: something there was not typed.
- A service passed into a view, a modal outside a portal, `View.pending` placed before
  `View.recover`, a route mounted with the wrong page.

Build errors (the Vite plugin stops the build and names the file, line and rule):

- `jsx-only-in-views`: JSX inside a call, or in an expression that is not a ternary, `&&` or a `.map`
  of a view.
- `row-without-a-key`, `row-not-followed`: a row of `.map` with no `key`, or that is not one element made
  from the item alone.
- `prop-read-once`: a prop of a view read outside its JSX, or taken with a default, rest or nested
  pattern. `effect-in-a-hole`: an expression in a view that changes something.
- `handle-read-as-value`: UI state or a `Reactive` tested as if it were its value.
- `no-effect-run-in-views`: `Effect.run*` in a view file.
- `state-only-through-spar`: `Ref.make`, `SubscriptionRef.make`, `SynchronizedRef.make`,
  `MutableRef.make`, `TxRef.make`, `let`, `var`. State the framework did not make is state the
  log cannot show and the devtools cannot rewind.
- `backend-only-through-spar`: `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`,
  `sendBeacon`, `FetchHttpClient.layer`, and imports of axios, ky, got, superagent,
  graphql-request, openapi-fetch, `@trpc/client`, `@apollo/client`, socket.io-client. A call the
  framework did not make is a call missing from the trace.

The two `-through-spar` rules look at app source. They skip `node_modules`, tests, config files,
`scripts/` and any `server/` folder (server code is not page state).

House rules the linter holds everywhere: no loops, no mutation, no comments, no casts, `type`
not `interface`, no nested ifs.

## UI state and app state

UI state is what one component remembers about its own screen: a menu is open, what was typed,
which tab is showing. It is made with `UiState.make` in that component's Effect, lives in one tree
by component path, and goes away when the component unmounts. Nothing else can write it.

App state is what the app knows: the agents, the notes, the cart. It lives in a store. A store is
a Schema for the state, named actions with pure reducers, and named selectors. It changes only
through `store.commands.<action>(payload)`, and every command is an entry in the store's log.

Keep in the state only what cannot be worked out from the rest. A total, a count, a "has any",
a filtered or sorted list is a selector over the state, never a field that every reducer has to
remember to update: `total: Store.selector(Schema.Int, (state: State) => state.counts.reduce((sum, c) => sum + c.count, 0))`.
A second copy of a value is a value that can disagree with the first.

A store does not have to be declared at the root. `SomeStore.with(Component)` makes one unit of a
store and the component that uses it. Mount that unit twice and there are two stores, each with
its own state, each registered in the same root registry the devtools read. So it is still model,
view, update: one registry, one log, every change an action. It only does not look like it,
because the store and its view sit in the same file.

## Flows and server data

Read the "State, events that interleave, and server data" part below before writing any store
with async work. The short version:

- Work that takes time is a task of the store (`Store.task`): `run` is the Effect, `finish`
  changes the state once with what it returned, `mode` says what a second start does, and
  `refuses` names the commands refused while it runs. Read `store.running.<task>` for a busy
  state; never store a flag. Every start, finish and refusal is in the log and the trace.
- Never write slow work as a `phase` field that one command sets and a later command clears
  (`resetClicked`, then `resetCompleted` from an Effect): if that Effect fails or never runs the
  phase stays set for good, anyone can send the clearing command early, and every other action
  must remember to check the phase. Make the work a task.
- A task's `run` may use services (a server client, a query). The store's layer then needs them:
  write `TheStore.layer.pipe(Layer.provide(Server.layer))` once. Never `Effect.provide` a layer
  inside `run`, which builds a fresh service on every start.
- Server data is a `Query.Tag`. Views never fetch and props never carry server data: an Effect
  that needs it reads `TheQuery.read(input)` itself.
- When only the newest run matters (a search box, a filter), give the task `mode: "switch"`,
  which stops the one before; or load it with a Query.
- When a second press must not start the work again (Pay, Save, Send), list the task in its own
  `refuses`.
- To change one row of a long list in a reducer, return `Store.withRow(state.rows, index, row)`:
  the list rewrites that row only.
- A query's handle is `{ result, refetch }`, `result` being Effect's `AsyncResult`. Show it with
  `Query.shown(handle, { loading, failed, loaded })` or `Query.valueOr(handle, fallback)`, and use
  `Query.valueOf(handle)` only for a query that cannot fail. Never keep a loading flag of your own.
  While the next page or filter loads,
  `result` stays the last `Success`, marked `waiting`; for "load more", use `TheQuery.pages`.
- A query with no input is asked for with no argument, `yield* TheQuery.ask()`. Giving it an
  input, such as one made from another query's value, does not compile (`SPAR_NEEDLESS_WAIT`).
- A draft the user is typing is never overwritten with a saved or loaded value. Keep both.
- Spar reports three timing mistakes while the app runs (`SPAR_DUPLICATE_CALL`,
  `SPAR_TYPING_REPLACED`, and `SPAR_REFUSALS_PILED_UP` when a command is refused three times
  while one task runs: disable what sends it with `store.running.<task>`). After a
  change, run the app and read the log for `noticed` and `waited` entries; each names its fix.
- A store's layer needs no `SecureRandom` from you. A UI write (`UiState.set`, `update`) can be
  yielded inside `Effect.gen`. Give every reducer its state type: `(state: State, payload) => ...`.
- A form field's problem is shown by `TextField`, `Select` and `Checkbox` with the role `alert`.

## The backend

Declare the contract once, in a file both sides import:

```ts
export class Agents extends RpcGroup.make(
  Rpc.make("Describe", {
    payload: { name: Schema.String },
    success: Started,
    error: NoRecord,
  }),
  Rpc.make("Start", {
    payload: { name: Schema.String, idempotencyKey: Schema.String },
    error: ServerUnreachable,
  }),
  Rpc.make("Started", { success: Schema.Array(Schema.String) }),
  Rpc.make("Users", { success: Schema.Array(User) }),
  Rpc.make("Lookup", { payload: { kind: Schema.String, id: Schema.String }, success: Found }),
) {}
```

(`apps/sidebar/src/api.ts`)

On the page, `Backend.rpc(Agents, url)` gives a typed client. Its calls are spans in the trace of
whatever caused them, the trace context travels to the backend in the request, and the backend's
spans join the same trace. Provide `Backend.layer` once, where the app is mounted.

## Devtools

`sparDevtools({ backends })` from `spar/devtools/vite` adds the tools on the dev server only. In
the page they give the inspector, the one log with rewind, step and fork, the trace waterfall
across page and backend, and the stores with their outbox. No collector has to run to see a
trace.

An agent gets the same over MCP (`bun run --filter @spar/devtools-mcp start`, then connect to
`http://127.0.0.1:4188/mcp`) or from a shell
(`bun run --filter @spar/devtools-mcp cli call <tool> '<json>'`). A useful loop when debugging:

1. `get_timeline` to see what happened, in order.
2. `step` with `by: -1` to walk back; each answer has the moment and the spans it caused.
3. `diff_states` to see what an action changed in a store.
4. `fork`, then `run_action` or `set_ui_state` to try something else from that point.
5. `switch_branch` with `branch: 0` to return to what really happened.

## Working in this repo

- `bun run showcase` starts the showcase app, its backend and the devtools.
- `bun run check` is everything that must pass: format, lint, types, tests with 100% coverage,
  the forbidden-code proofs, the production build check.
- `bun run bench` reruns the benchmarks and rewrites `docs/benchmarks.md` and
  `docs/benchmarks.html`.
- Browser suites are moon tasks: `bun run moon run sidebar:features sidebar:walkthrough
  sidebar:devtools sidebar:traced demo:browser stories:play ssr:browser --concurrency 1`.
- Only run tools through package scripts or moon tasks.


# Routes, data and no waterfalls

The short version: declare the data a component needs in that component, pass values down as
props the way you always would, and Spar loads everything that can load at once. You do not write
loaders, fragments or lists of dependencies.

### Start here: a prop from a store, a query that uses it

A parent reads a value from a store and passes it to a child. The child declares a query that
uses the prop.

```tsx
export class OrdersQuery extends Query.Tag<OrdersQuery>()("shop/Orders", {
  input: Schema.Int,
  success: Schema.Array(Order),
  failure: ServerUnreachable,
  load: (userId: number) => Effect.flatMap(Effect.service(Server), (found) => found.orders(userId)),
  staleAfter: "30 seconds",
}) {}
```

(`packages/spar/test/serverData.test.tsx`)

```tsx
export const Orders = Effect.fn("Orders")(
  function* ({ userId }: { readonly userId: Reactive.Reactive<number> }) {
    return { orders: yield* OrdersQuery.ask(userId) }
  },
  Effect.map((props) => (
    <p>
      {Reactive.map(props.orders.result, (result) =>
        AsyncResult.match(result, {
          onInitial: () => "Loading orders",
          onFailure: () => "The orders could not be loaded",
          onSuccess: ({ value, waiting }) => `${value.length} orders${waiting ? ", updating" : ""}`,
        }),
      )}
    </p>
  )),
)
```

(`packages/spar/test/serverData.test.tsx`)

```tsx
export const Parent = Effect.fn("Parent")(
  function* () {
    const people = yield* PeopleStore

    return { selected: people.select.selectedId }
  },
  Effect.map((props) => <Orders userId={props.selected} />),
)
```

(`packages/spar/test/serverData.test.tsx`)

That is the whole of it. Provide `OrdersQuery.live` where the app is mounted and it works.

What Spar does with it:

1. `yield* TheQuery.ask(input)` returns at once with a handle: `result`, a reactive Effect
   `AsyncResult`, and `refetch`. No component's Effect waits for data.
2. Because nothing waits, the parent goes straight on to draw its children, and they draw theirs.
   Every query in the tree is reached in one pass, and every query with an input starts then,
   together.
3. The query runs in its store, which lives at the root. The component can unmount and the
   answer still arrives and is kept. Two components that ask for the same input share one
   request.
4. When the prop changes, the query for the new value starts. An input that was loaded recently
   enough (`staleAfter`) is shown from the cache with no request.

A query that needs another query's answer takes its input from that answer:

```tsx
const ReportPage = Effect.fn("ReportPage")(
  function* ({ params }: At<typeof Report.Type>) {
    const report = yield* ReportQuery.ask(Reactive.map(params, (now) => now.report))
    const author = yield* AuthorQuery.ask(
      Reactive.map(report.result, (result) => Option.fromNullishOr(foundIn(result)?.authorId)),
    )

    return { report: report.result, author: author.result }
  },
  Effect.map(
    View.of((props) => (
      <section class="segment" aria-label="Report">
        <h1>
          <output aria-label="Report name">{labelOf(props.report)}</output>
        </h1>
        <p>
          <output aria-label="Report status">{statusOf(props.report)}</output>
        </p>
        <p>
          Written by <output aria-label="Author name">{labelOf(props.author)}</output>{" "}
          <output aria-label="Author status">{statusOf(props.author)}</output>
        </p>
      </section>
    )),
  ),
)
```

(`apps/sidebar/src/DeepPage.tsx`)

While the input is none the author query is `waiting`. The moment the report answers, it starts.
That is the only waterfall Spar allows, it is the one the data really has, and it shows: as the
`waiting` status, and in the trace, where the author's request says "input from Report . value".

The one rule: pass a changing value down as the reactive value it is (`Props.Reactive`), which is
how Spar passes changing values anyway. If you read it out into a plain number first, the child's
query cannot follow it when it changes.

### Routes

A route is a path and a Schema. Fields named in the path are path params; every other field is a
search param. Links and navigation take the decoded params, so a wrong param is a type error.

```ts
export const orgRoute = Router.route("/org/:org/*", Org)
```

(`apps/sidebar/src/Deep.ts`)

A link is `router.link(route, params)`, with the params typed by the route's Schema.

A route inside another is declared under it, so its path is written once. The parent must end
with `/*`, and the Schema must carry every param of the whole path; both are compile errors
otherwise:

```ts
export const teamRoute = Router.under(orgRoute, "/team/:team/*", Team)
```

(`apps/sidebar/src/Deep.ts`)

```ts
export const memberRoute = Router.under(teamRoute, "/member/:member/*", Member)
```

(`apps/sidebar/src/Deep.ts`)

Segments nest with open-ended routes and an outlet in each layout. `Router.live` keeps a layout
mounted while only its params change and gives it the params as a reactive value, which is what a
query wants as its input. In the showcase each segment asks for its own data from its params and
places the next segment's outlet:

```tsx
const segment = <Params, R>(
  kind: string,
  query: Asked<R>,
  params: Reactive.Reactive<Params>,
  pick: (params: Params) => string,
) =>
  Effect.map(query.ask(Reactive.map(params, pick)), (handle) => ({
    kind,
    label: Reactive.map(handle.result, labelOf),
    status: Reactive.map(handle.result, statusOf),
  }))
```

(`apps/sidebar/src/DeepPage.tsx`)

```tsx
const inner = <Params, Path extends string, R>(
  route: Router.Route<Params, Path>,
  page: View.Built<{ readonly params: Reactive.Reactive<Params> }, never, R>,
) =>
  Effect.map(
    Router.outlet({ routes: [Router.live(route, page)], otherwise: DeepMissingView }),
    (shown) => ({ inner: shown }),
  )
```

(`apps/sidebar/src/DeepPage.tsx`)

```tsx
export const OrgSegment = Effect.fn("OrgSegment")(function* ({ params }: At<typeof Org.Type>) {
  return {
    ...(yield* segment("Organisation", OrgQuery, params, (now) => now.org)),
    ...(yield* inner(teamRoute, TeamSegment)),
  }
}, Effect.map(SegmentView))
```

(`apps/sidebar/src/DeepPage.tsx`)

There is no separate route tree to keep in step: the nesting is the outlets, and the paths follow
from `under`.

A page five segments deep written this way starts all five segments' requests together. The
showcase has one (`apps/sidebar/src/Deep.ts`), and its browser check reads the backend's own
spans and fails if the five do not start together or if the sixth does not wait for the one it
needs (`apps/sidebar/scripts/deep.ts`).

### Preload on intent

A link has `onIntent`. Put it on the anchor (`onPointerenter={link.onIntent}` and
`onFocus={link.onIntent}`, beside `href={link.href}` and `onClick={link.onClick}`) and pointing at
the link, or focusing it, starts the target page's queries before the click.

Spar rehearses the target: it mounts the app at that address without drawing anything, which
reaches every `ask` on the way, and throws the result away. The queries are real and their answers
stay in their stores, so the click finds the data there. Leave `onIntent` off a link whose page
should not be preloaded. `router.preload(route, params)` does the same from code.

Links you did not write as JSX, such as the ones in trusted markup rendered from markdown, follow
in place when their container has `onClick={router.followLinks}`. A plain click on a link to this
site goes through the router; a link to another site, one with `target` or `download`, a link to
a heading on the same page, and a click with a modifier key are left to the browser.

### Loading a page's code when it is first shown

```tsx
const pages = Router.outlet({
  routes: [
    Router.on(home, EmptyPageView),
    Router.on(agentRoute, AgentPage),
    Router.live(
      orgRoute,
      View.split(DeepLoadingView, () =>
        import("./DeepPage.tsx").then((module) => module.OrgSegment),
      ),
    ),
  ],
  otherwise: MissingPageView,
})
```

(`apps/sidebar/src/Shell.tsx`)

`View.split` shows the placeholder, a view that takes the same props, until the code has
arrived. Routes, param Schemas and query classes stay in the main bundle because the query layers
are provided at the root; the components and their views are what is split off. Preloading a link
fetches the code too, since the rehearsal mounts the page. On the server and while taking over a
server-drawn page the real component is used, not the placeholder. The showcase's deep page is
loaded this way, as above.

### Pending and failure, per segment

Each segment shows its own query's `result`, so one slow segment does not blank the others. For
a component whose own Effect can wait or fail, `View.pending(placeholder)` and
`View.recover(failure, view)` wrap that component alone. A query takes `retry`, a schedule,
and stays `loading` until the schedule gives up.

### What makes a waterfall, and how Spar stops it

One thing: a component whose Effect waits. Everything below it mounts late, so their queries
start late.

- The build refuses a wait written straight into a component's generator: `yield*` of
  `Effect.sleep`, `Effect.promise`, `Effect.tryPromise`, `Effect.callback`, `Deferred.await`,
  `Fiber.join` (rule `no-waiting-in-components`). A wait in a handler, in a service's Effect or
  anywhere outside a component is fine.
- The build cannot see a wait behind a call such as `yield* server.describe(name)`, or in an
  Effect written outside the component and yielded in it. For that,
  any component that takes a frame or more before its children can mount gets a `waited` entry in
  the log with its name and the milliseconds, and `spar.waited_ms` on its span.

Forbidden, in short: fetching in a component's Effect (ask a query), and passing server data down
through props (the component that needs it asks for it, or a store's action reads the query with
`TheQuery.read(input)`).

### Seeing it

One navigation is one trace, whether it started with a link, `router.go` or the browser's Back
and Forward buttons (those run in a span named `Router.popstate`): the click, the route change, each segment mounting, each query's
request, the calls they make, the backend's spans, and each answer landing. In the devtools trace
panel, lenses show one kind at a time:

| Lens      | What it keeps                                                                          |
| --------- | -------------------------------------------------------------------------------------- |
| Rendering | Components mounting, and each event a component handled (`on click`, with its view)    |
| Data      | Queries: each request, its call, its answer, and what a dependent one's input was from |
| Stores    | Store commands                                                                         |
| Backend   | Spans the backend recorded                                                             |

A request that waited for another query's value draws that wait as a line before its bar, from
when the other was asked for to when this one started. Data that was already there (after a
preload, or going back) is a short `<query key>/served` span that links to the trace that loaded it.

Hovering a link and then clicking it follows one rule. Hovering starts the target page's
queries in the hover's own trace. When the click asks for the same queries, nothing is asked
again, whether the hover's requests have answered or are still on their way. The click's
trace gets a `served` span for each one, saying "served from what trace … loaded" and linking
to the hover's trace. So each request is recorded once, in the trace that started it, and the
click's trace says where its data came from.

When three or more requests each waited for the one before, or when a request had the same input
as the one it waited for, the trace panel says so above the spans with the code
`SPAR_QUERY_CHAIN`, names the requests in order with how long after the one before each started, and says which one
looks avoidable. A chain of
two with different inputs, such as a report and then its author, is not reported.

An agent gets the same with `get_trace` and a `lens`, or `get_navigation` for the newest
route change, which also carries the chains. From a shell:

```sh
bun run --cwd packages/devtools-mcp cli trace --lens data
```

prints that navigation as an indented waterfall: each span, when it started, how long it took and
what it waited for. `--back 1` is the navigation before; `--id` takes a trace id.

### On the server

`Server.render` draws the page, waits until every query has settled, and draws again until a
pass finds nothing still loading. That covers queries inside a routed page or a list, which only
start once the page is drawn, and dependent ones. The queries' stores travel with the page like
any store's, so in the browser the first `ask` finds its data and makes no request. Data the
server or a link preload loaded is used once by the first `ask` that wants it, whatever the
query's `staleAfter`; asks after that follow `staleAfter`, which is 500 ms unless set (give
`"0 millis"` to ask again every time).

The server boundary is one Effect RPC group and one service with two layers. On the server the
layer reads the database; in the browser it calls the group over `Backend.rpc`. The query's
`load` is the same code on both sides. `apps/ssr` shows it with a routed product page: its
browser test fails unless the page arrives with what its two queries loaded, the browser asks for
none of it again, a link to another product makes exactly two calls in one trace that reaches the
database's spans, and going back loads no new document.

#### Sending a page in pieces

`Server.render` and `renderToStream` wait for every query, so the page arrives complete and
works without JavaScript. `Server.renderInPieces` does not wait:

```ts
const inPieces = (url: string) =>
  Effect.map(
    Effect.context(),
    (context) =>
      new Response(
        Stream.toReadableStreamWith(
          Stream.encodeText(
            Server.renderInPieces(Site, {
              layer: layer(url, "300 millis"),
              open,
              close: "</div>",
              script: client,
              end: "</body></html>",
            }),
          ),
          context,
        ),
        { headers: { "content-type": "text/html; charset=utf-8" } },
      ),
  )
```

(`apps/ssr/scripts/site.ts`)

It sends the page as first drawn, with each query showing its own `loading` or `waiting`
state, and the state it had then. The queries go on running on the server, dependent ones too,
and each time their stores change the new state follows as a small script. The browser hands each
piece to the query's store (the store's log shows it as `streamed`), the views update, and the
browser asks the backend for nothing. The whole response is one render in one trace. The server
code chooses per page which of the two to call.

Each data piece is followed by the parts of the page that data changed. The server draws the page
again, compares each component with what it last sent, and sends only the components whose own
markup changed, each as finished HTML in a `<template>` with a one-line script that puts it
between that component's two marks. In a page sent in pieces every component is wrapped in
`<!--spar(-->` and `<!--spar)-->`, and the takeover removes the marks as it reaches them, without
making any node again. A slow supplier on a product page arrives as the product's component
alone, not the page around it. When what changed is outside every component, the whole root
(`#root`, or the `root` option's selector) is sent instead. Each round is a `Server.piece` span
in the trace of the render, with how many parts it sent. The script does nothing once the app has
started taking the page over (the root is marked `data-spar-taken`), so the server's HTML never
lands on a page the app is drawing.
So a slow or blocked bundle still leaves the reader with the finished page, and when the bundle
does arrive, the pieces that came before it are applied before its first draw, so it takes over
the finished page as it is.

What to know: the client script must be `async`, or the browser runs it only after the last
piece. With scripts turned off, the pieces cannot run, so each round that changed the page also
sends the whole page as drawn so far inside `<noscript>`, which such a browser shows; a style
sent with the first draw shows only the newest round and hides the page as first drawn. The page
then fills in round by round, every component in its place. A browser with scripts on reads
`<noscript>` as text and uses the pieces. While pieces are still coming the browser does not ask for data it lacks; the last piece says the
server is done, and whatever is still missing then is asked for by the browser. That covers a
query first asked for by a component that only mounts once data is there (a row of a loaded
list), which the server does not run. If the connection drops part way, the document ends without that last piece; the browser
notices the end and asks for what is missing itself.

From TanStack Start this takes: the same loading code on both sides, the cache sent with the page
and picked up in the browser, a typed server boundary, and a choice per page between a complete
page and one sent in pieces. It does not take: routes from files, or server functions made by a
compiler. What is sent in pieces is data and the finished HTML of each component it changed, drawn
by the same components the browser runs. There are no server components and no second kind of
component.

### Not built

- A span for the code of a split page arriving.


# Principles

What Spar is built on. Each one says what it is and what it rules out.

### It is Effect all the way down

A component is an Effect that builds what its view needs, then a pure view. Whatever it needs is a
service in its type, and whatever can go wrong is a typed error in its type. The app cannot start
until its services are provided and its errors are handled. Work that takes time is an Effect too,
so it can be cancelled, retried and traced, and it stops when the part of the page that started it
goes away.

TypeScript gives every JSX expression one type, so what a child written as a tag needs cannot be
part of its parent's type. The build follows children across files and checks it instead, and a
child that can still fail cannot be written as a tag.

Rules out: a missing provider found in production, an error nobody handled, and work left running
after the user has moved on.

### The view runs once

A component draws its page once. A value that can change is bound to the one piece of text or the
one attribute that shows it, and when it changes only that piece is written. Nothing renders again.

Rules out: stale closures, dependency arrays, memoization, and every bug that comes from a component
function running a second time.

### State lives in one place and changes by name

The app's state lives in stores. A store changes only through commands it names, each with a
Schema for what it carries, and every command goes into one log in the order it happened. State
that only the screen cares about, such as whether a menu is open, sits beside the component that
owns it, and is in the same log.

Rules out: state changed from somewhere nobody can find, and two copies of the truth drifting
apart.

### Data is declared where it is used

A component says which data it needs. It never fetches. Everything asked for at the same time
starts at the same time, one request runs for each input however many components want it, and a
late answer never lands over a newer one.

Rules out: request waterfalls, the same request made by every row of a list, and loading flags kept
by hand.

### Nothing the user did is lost

What must reach the server is saved on the device first, then sent until the server confirms it,
with a key that makes a resend harmless.

Rules out: work that vanished because a request failed, a tab closed or the network dropped.

### Everything that happens can be seen

Every command, change, route and request is one entry in one log, and each belongs to a trace that
starts at the click and runs through the store, the request and the server. The devtools, and an
agent, can read it, step back through it and branch from any moment.

Rules out: guessing what happened.

### Mistakes stop before they run

Where the types can refuse a mistake, it does not compile. Where the build can see it, the build
stops. What can only be seen while the app runs is reported then. Every report has a code, a place
and a fix.

Rules out: errors that nobody, person or agent, can act on.

### One way to do each thing

There is one way to hold app state, one way to hold what only the screen cares about, and one way to
load data, so code written by different people, or by agents, looks the same.

Rules out: a codebase that mixes three styles of the same thing.


# The render core

Spar is two layers. The render core, `spar/render`, draws. It has no opinion about where your data
lives. Stores, UI state and queries are the second layer, in `spar`, and are built on the core's
public API. This page is the core on its own; [When you need a store](when-you-need-a-store.md) says
when to go further.

Every example below is copied from code in this repo that is type-checked and tested.

### Set it up

JSX is the same in both layers: `"jsx": "react-jsx"` and `"jsxImportSource": "spar"` in
`tsconfig.json`. In `vite.config.ts` use `sparRender` from `spar/transform/vite`. It checks JSX and
names components, as `sparJsx` does, without the second layer's rule that state lives in a store.

### A component is an Effect of its view

It is a function that returns an Effect, made and named with `Effect.fn`. The Effect builds what the
view needs, and the pure view comes last, in `Effect.map`:

```tsx
const counting = Effect.gen(function* () {
  const count = yield* SubscriptionRef.make(0)

  return {
    count: Reactive.fromRef(count),
    onAdd: SubscriptionRef.update(count, (n) => n + 1),
  }
})
```

(`packages/spar/test/renderGuide.tsx`)

```tsx
export const RefCounter = Effect.fn("RefCounter")(
  () => counting,
  Effect.map((props) => (
    <section aria-label="Counter">
      <output>{props.count}</output>
      <button onClick={props.onAdd}>Add 1</button>
    </section>
  )),
)
```

(`packages/spar/test/renderGuide.tsx`)

The Effect and the view run once. `Reactive.fromRef` makes a ref something a view can show, and when
it changes only the text that shows it is written. `SubscriptionRef.update(...)` is a value until the
click runs it.

With props, it takes them as an argument:

```tsx
export const Labelled = Effect.fn("Labelled")(function* (props: {
  readonly label: string
  readonly start: number
}) {
  const count = yield* SubscriptionRef.make(props.start)

  return {
    label: props.label,
    count: Reactive.fromRef(count),
    onAdd: SubscriptionRef.update(count, (n) => n + 1),
  }
}, Effect.map(LabelledView))
```

(`packages/spar/test/renderGuide.tsx`)

A component is written as a tag. With nothing to build, use `Effect.sync(() => <jsx />)`:

```tsx
export const Fruit = Effect.fn("Fruit")(() =>
  Effect.sync(() => (
    <main>
      <Labelled label="apples" start={1} />
      <Labelled label="pears" start={5} />
    </main>
  )),
)
```

(`packages/spar/test/renderGuide.tsx`)

JSX given to `Effect.succeed` is made before that Effect runs, so the build refuses it.

A plain arrow, `() => Effect.map(...)`, works as a tag too, but Effect's `lazy-effect` lint refuses
an exported one with no arguments. `Effect.fn` passes it, and gives the component a span.

### A reducer

Offer messages to a `Queue` and fold them with a Stream:

```tsx
const update = (count: number, message: Message): number =>
  Match.valueTags(message, { Added: () => count + 1, Reset: () => 0 })
```

(`packages/spar/test/renderGuide.tsx`)

```tsx
const reducing = Effect.gen(function* () {
  const messages = yield* Queue.unbounded<Message>()
  const count = yield* Reactive.fromStream(
    0,
    Stream.fromQueue(messages).pipe(Stream.scan(() => 0, update)),
  )

  return {
    count,
    onAdd: Effect.asVoid(Queue.offer(messages, Message.cases.Added.make({}))),
    onReset: Effect.asVoid(Queue.offer(messages, Message.cases.Reset.make({}))),
  }
})
```

(`packages/spar/test/renderGuide.tsx`)

```tsx
export const ReducerCounter = Effect.fn("ReducerCounter")(
  () => reducing,
  Effect.map((props) => (
    <section aria-label="Counter">
      <output>{props.count}</output>
      <button onClick={props.onAdd}>Add 1</button>
      <button onClick={props.onReset}>Reset</button>
    </section>
  )),
)
```

(`packages/spar/test/renderGuide.tsx`)

### Atoms

```tsx
const following = Effect.gen(function* () {
  const registry = yield* AtomRegistry.AtomRegistry

  return {
    count: yield* Reactive.fromAtom(countAtom),
    onAdd: Effect.sync(() => registry.update(countAtom, (n) => n + 1)),
  }
})
```

(`packages/spar/test/renderGuide.tsx`)

```tsx
export const AtomCounter = Effect.fn("AtomCounter")(
  () => following,
  Effect.map((props) => (
    <section aria-label="Counter">
      <output>{props.count}</output>
      <button onClick={props.onAdd}>Add 1</button>
    </section>
  )),
)
```

(`packages/spar/test/renderGuide.tsx`)

### A store you bring

A store is an Effect service. Define it once and give it with a Layer. It lives outside rendering,
any component asks for it, and the layout between them knows nothing about it:

```tsx
export class Counts extends Context.Service<
  Counts,
  { readonly count: SubscriptionRef.SubscriptionRef<number>; readonly add: Effect.Effect<void> }
>()("guide/Counts") {
  static readonly layer = Layer.effect(
    Counts,
    Effect.gen(function* () {
      const count = yield* SubscriptionRef.make(0)

      return Counts.of({ count, add: SubscriptionRef.update(count, (n) => n + 1) })
    }),
  )
}
```

(`packages/spar/test/renderGuide.tsx`)

```tsx
const Total = Effect.fn("Total")(
  () => Counts,
  Effect.map((counts) => <output>{Reactive.fromRef(counts.count)}</output>),
)
```

(`packages/spar/test/renderGuide.tsx`)

```tsx
const Add = Effect.fn("Add")(
  () => Counts,
  Effect.map((counts) => <button onClick={counts.add}>Add 1</button>),
)
```

(`packages/spar/test/renderGuide.tsx`)

```tsx
export const Page = Effect.fn("Page")(() =>
  Effect.sync(() => (
    <main>
      <Total />
      <article>
        <Add />
      </article>
    </main>
  )),
)
```

(`packages/spar/test/renderGuide.tsx`)

`View.provide` gives a part of the page a store of its own, for as long as it is mounted:

```tsx
const OwnPage = View.provide(Counts.layer)(Page)
```

(`packages/spar/test/renderGuide.tsx`)

### Data that takes time

A fetch is an Effect the component yields, and its failure is in the component's type until
something handles it. A component that can still fail cannot be written as a tag.

```tsx
const reading = Effect.flatMap(Weather, (weather) =>
  Effect.map(weather.now, (degrees) => `${degrees} degrees`),
)
```

(`packages/spar/test/renderGuide.tsx`)

```tsx
export const FetchedOrOffline = Effect.fn("FetchedOrOffline")(
  Fetched,
  Effect.catchTag("Offline", () => Effect.sync(() => <p>You are offline</p>)),
)
```

(`packages/spar/test/renderGuide.tsx`)

`Effect.catchTag` covers what fails while the component is built. Work that runs later, such as
polling, handles its own failures:

```tsx
const polling = Reactive.fromStream(
  "",
  Stream.fromEffectSchedule(
    Effect.catchTag(reading, "Offline", () => Effect.succeed("offline")),
    Schedule.spaced("10 seconds"),
  ),
)
```

(`packages/spar/test/renderGuide.tsx`)

What a user types reaches an Effect the same way: a handler that takes the event and returns one.

```tsx
export const Search = Effect.fn("Search")(
  function* (props: { readonly find: (text: string) => Effect.Effect<string> }) {
    const typed = yield* SubscriptionRef.make("")
    const found = yield* Reactive.fromStream(
      "",
      SubscriptionRef.changes(typed).pipe(
        Stream.debounce("50 millis"),
        Stream.switchMap((text) => Stream.fromEffect(props.find(text))),
      ),
    )

    return { found, onType: (text: string) => SubscriptionRef.set(typed, text) }
  },
  Effect.map((props) => (
    <label>
      Place
      <input onInput={(event) => props.onType(event.currentTarget.value)} />
      <output>{props.found}</output>
    </label>
  )),
)
```

(`packages/spar/test/renderGuide.tsx`)

### Lists

```tsx
export const Names = Effect.fn("Names")(
  (props: { readonly names: Reactive.Reactive<ReadonlyArray<string>> }) => Effect.succeed(props),
  Effect.map(
    View.of(({ names }) => (
      <ul>
        {names.map((name) => (
          <Row key={name} name={name} />
        ))}
      </ul>
    )),
  ),
)
```

(`packages/spar/test/renderGuide.tsx`)

A view draws a list with `.map` and a `key`, and chooses with a ternary or `&&`. `Reactive.mapBy` and
`Reactive.when` make the same in an Effect, as an element to place in the view.

### Mount it

```tsx
export const program = (target: HTMLElement) => mount(Page, { target, layer: Counts.layer })
```

(`packages/spar/test/renderGuide.tsx`)

`mount` takes a component with no errors left and a layer for what it needs. What a child written as
a tag needs is not in its parent's type, because TypeScript gives every JSX expression one type, so
the build follows children to the layer given here and stops on a service nothing gives.

### What it does not do

Nothing in the core names a change. So on its own there is no log, no replay or rewind, no timeline
in the devtools, and no state sent from a server or kept on the device. Those need names and schemas
for changes, which is what the second layer adds.


# When you need a store

You need one when state has to outlive the component that made it, or when components that are not
parent and child both need it. Otherwise a ref inside the component is enough, passed down as an
ordinary prop.

### Can you do without Spar's stores?

Yes. A `SubscriptionRef` inside an Effect service already is a store: defined once, given with a
Layer, read by any component, and alive outside rendering.

```tsx
export class Counts extends Context.Service<
  Counts,
  { readonly count: SubscriptionRef.SubscriptionRef<number>; readonly add: Effect.Effect<void> }
>()("guide/Counts") {
  static readonly layer = Layer.effect(
    Counts,
    Effect.gen(function* () {
      const count = yield* SubscriptionRef.make(0)

      return Counts.of({ count, add: SubscriptionRef.update(count, (n) => n + 1) })
    }),
  )
}
```

(`packages/spar/test/renderGuide.tsx`)

That is the [render core](render-core.md) alone.

### What a Spar store adds

Names and schemas for changes. The same counter as a `Store.Tag`:

```ts
import { Schema } from "effect"
import { Store } from "spar"

const State = Schema.Struct({ count: Schema.Finite })

type State = typeof State.Type

const initialState: State = { count: 0 }

export class CounterStore extends Store.Tag<CounterStore>()("demo/counter/CounterStore", {
  state: State,
  initialState,
  actions: {
    incremented: Store.action(Schema.Struct({ by: Schema.Finite }), (state: State, { by }) => ({
      count: state.count + by,
    })),
    reset: Store.action(Schema.Void, (): State => initialState),
  },
  selectors: {
    count: Store.selector(Schema.Finite, (state: State) => state.count),
    doubled: Store.selector(Schema.Finite, (state: State) => state.count * 2),
  },
}) {}
```

(`apps/demo/src/counter/CounterStore.ts`)

Because each change has a name and a payload that can be written down:

- every change is in one log, in order, and replaying the log gives the same state;
- the devtools and an agent can read it, step back through it and branch from any moment;
- a task can say once which commands are refused while it runs, and no reducer has to check;
- the state can be sent from a server, or kept on the device and come back after a reload.

If you want none of these, you do not need one.

### Which kind of state is it?

| Who would miss it                               | Where it goes         | Layer       |
| ----------------------------------------------- | --------------------- | ----------- |
| One component, and nothing needs it in the log  | A ref in its Effect   | Render core |
| Unrelated components, and nothing needs the log | A service of your own | Render core |
| One component, and it should rewind and restore | `UiState.make`        | `spar`      |
| The app                                         | A `Store.Tag`         | `spar`      |
| The server                                      | A `Query.Tag`         | `spar`      |

In an app on the second layer the build refuses the first two, so that no state is missing from the
log. An app uses one layer or the other: pick the core when you bring your own data flow.
[State and server data](state-and-server-data.md) goes further into the last three.


# API reference

Everything is imported from `spar` unless a line says otherwise. Each section names a file in this
repo where the API is used and type-checked.

### Which layer each is in

| Layer                       | Sections                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| Render core (`spar/render`) | Component, View, Markup, Reactive, Events, Handle, Overlay, Renderer, Timeline                      |
| Spar (`spar`), on the core  | Props, UiState, Store, State, Query, Form, Outbox, Tabs, Backend, Router, App, Server, the devtools |

`spar` also gives everything in the core.

### Component

A component is a function that returns an Effect of its view. `Effect.fn("Name")` makes and names it:
the generator yields whatever it needs and returns the props for the view, and the pure view comes
last, in `Effect.map`. The view gets what the generator returned and nothing else, so a prop from
the parent that it draws is returned too. Both run once, on mount.

```tsx
export const hovering = Effect.map(UiState.make("hovered", Schema.Boolean, false), (hovered) => ({
  hovered: UiState.value(hovered),
  onEnter: UiState.set(hovered, true),
  onLeave: UiState.set(hovered, false),
}))
```

(`packages/spar/test/components.tsx`)

```tsx
export const Avatar = Effect.fn("Avatar")(
  function* ({ name }: { readonly name: string }) {
    return { name, initials: name.slice(0, 1).toUpperCase(), ...(yield* hovering) }
  },
  Effect.map(
    View.of((props) => (
      <figure aria-label={props.name} onPointerenter={props.onEnter} onPointerleave={props.onLeave}>
        <span>{props.initials}</span>
        <figcaption hidden={!props.hovered}>{props.name}</figcaption>
      </figure>
    )),
  ),
)
```

(`packages/spar/test/components.tsx`)

A component must name itself: the build refuses one made without `Effect.fn("Name")`, and a view
with no name given to what mounts it (`SPAR_COMPONENT_WITHOUT_A_NAME`).

What the generator yields is in the component's type: the services it needs and the errors it
can fail with. `App.mount` refuses a component whose needs its layer does not meet, or whose
errors nothing handles.

| In the generator                                     | What it gives                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| `yield* TheStore`                                    | A store's selectors (`store.select`) and commands (`store.commands`).           |
| `yield* UiState.make(name, Schema, initial)`         | One piece of UI state, kept in the UI tree and rewound with everything else.    |
| `yield* TheQuery.ask(input)`                         | A query's handle. The input can be a reactive value made from the props.        |
| `yield* Events.onWindow("keydown", handler)`         | A listener for as long as the component is mounted.                             |
| `yield* Effect.forkScoped(effect)`                   | Work that runs for as long as the component is mounted.                         |
| `yield* pipe(list, Reactive.mapBy(key, Row, props))` | A keyed list made in the Effect, as an element. In a view, use `.map`.          |
| `yield* pipe(open, Reactive.when(Panel, props))`     | A component shown while a boolean is true, as an element. In a view, a ternary. |
| `yield* View.mount(Child, props)`                    | A child's element, when the child can still fail: its error joins the parent's. |
| `yield* anyEffect`                                   | Anything else. Shared behaviour is an Effect that returns props, spread in.     |

| Form                                                      | What it is                                                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `Effect.fn("Name")(generator, Effect.map(View.of(view)))` | A component: the Effect that builds the props, the pure view last.                              |
| `(props) => <jsx />`                                      | A view, for what has nothing to build. Plain data in, markup out. Named by its constant.        |
| `Props.of({ ... })`                                       | A last step of an Effect component: a Schema for each of its props, for the inspector.          |
| `Props.view({ ... })(view)`                               | A view with a Schema for each prop. Its props' types come from the Schemas.                     |
| `Component.using([...])`, `Component.seeing(view)`        | Tell the inspector what a component uses and what its view was given. The dev plugin adds them. |

A child component is written in JSX inside the view: `<Dropdown label="Sort by" onPick={pick} />`.
It keeps its own UI state, and runs with the services of the component that draws it. What it
needs is not part of its parent's type, because TypeScript gives every JSX expression one type, so
the build checks it instead: a child that needs a service no layer given to `App.mount` provides
(and no store beside a component above it) stops the build with `SPAR_CHILD_NEEDS_A_SERVICE`. A
child that can still fail cannot be a JSX tag; recover its error first, or yield `View.mount(Child, props)`.

#### A view with plain props

A view is a function with a component's name that gives JSX. Its props have plain types, and as a tag
each may be given plain or reactive: `<CountView count={count} />`. The view runs once. The build reads
what each expression in its JSX reads, so only that text or attribute changes when a value does.

`View.of` is only for handing a view to `Effect.map`.

```tsx
const BareView = ({ count, onAdd }: BareProps) => (
  <button onClick={onAdd}>{count > 2 ? <b>{count + 1}</b> : <i>{count}</i>}</button>
)
```

(`packages/spar/test/plainViews.test.tsx`)

As the last step of a component, inline or by name:
`Effect.map(View.of((props) => <output>{props.count + 1}</output>))`, `Effect.map(View.of(CountView))`.

- Read props in the JSX. The build refuses a prop read anywhere else (`SPAR_PROP_READ_ONCE`), an
  expression that changes something (`SPAR_EFFECT_IN_A_HOLE`), and giving `View.of` anything but a
  view's name or a function written in place (`SPAR_VIEW_OF_NEEDS_A_FUNCTION`). A handler reads a
  prop's value when it runs. The JSX can be a choice itself: `props.open ? <Panel /> : <Closed />`.
- A prop typed as a `Reactive` stays one, for `Reactive.map` and the like.
- UI state stays a handle where the prop's type says `UiState`, so an input can bind to it:
  `value={props.draft}`, `UiState.set(props.draft, text)`. To show or test its value, give the view
  `UiState.value(open)` and type the prop as the value. A handle that arrives where the type is of a
  value is followed as its value where only the value can be meant (`count + 1`, `open ? a : b`), and
  refused where either could be (`f(count)`, `SPAR_HANDLE_IN_A_CALL`). A component that takes a
  `Reactive` may be given UI state, so it gives its view `UiState.value(props.value)` too.
- An expression that follows a change must give a value: one that gives a `Reactive` is refused
  (`SPAR_REACTIVE_IN_A_HOLE`).
- A component reads its props once. Giving one a value that changes is refused when it mounts
  (`SPAR_REACTIVE_GIVEN_ONCE`); make the child a view with no Effect, or have it take a `Reactive` and give
  it `View.live(props.count)`.
- Choose what to show with a ternary or `&&`: `{props.open ? <Panel /> : <p>Closed</p>}`,
  `{props.count > 0 && <Badge />}`. An arm can be JSX, text or nothing (`null`, `undefined`, `false`),
  and holds expressions and conditions of its own. It is drawn when it is first shown and closed when
  it goes. JSX written as a component's prop, `<Divider label={<b>{props.text}</b>} />`, is drawn the
  same way and follows what it reads. JSX anywhere else in an expression is refused
  (`SPAR_JSX_OUTSIDE_VIEW`).
- What a view shows is text, a number, JSX, nothing, a list of these, or a `Reactive` of them. Anything
  else (a record, a function, `true`, an Effect, a Stream) is refused when it is drawn
  (`SPAR_CHILD_NOT_DRAWN`), and never shown as nothing. The same goes for an attribute, a class, a
  style, `ref`, `markup` and a handler (`SPAR_ATTRIBUTE_NOT_SET`), and for what a handler gives
  (`SPAR_NOT_AN_ACTION`).
- UI state is a handle, so testing it would always hold. The build refuses it
  (`SPAR_HANDLE_READ_AS_VALUE`) where a prop is typed as `UiState` or `Reactive` in the file, declared with
  `Props.State`, or made by the component's own Effect.
- Draw a list with `.map` and a key:
  `{props.items.filter(isOpen).map((item) => <li key={item.id}>{item.name}</li>)}`. A row is followed
  as the view is: it runs once for each key, and only what reads a changed item changes. It can take
  the item's fields by name, hold lists and conditions of its own, and read the view's props. What
  the key reads (`item.id`) is fixed in its row, so a component can take it as a prop; anything else of
  the item is given as `View.live(item)`. A row with no key (`SPAR_ROW_WITHOUT_A_KEY`), and one that
  takes its index or is not one element (`SPAR_ROW_NOT_FOLLOWED`), is refused.
- `Reactive.mapBy` and `Reactive.when` make a list or a choice in the Effect, as before.
- A component that lays out its children by how many there are (a group that gives each `1/n` of its
  width) takes them as one `Element` (several are written inside `<>...</>`) and reads `View.count(children)`,
  a `Reactive<number>`. A keyed list
  counts its rows and follows them; a fragment adds up its children; `null`, `undefined` and booleans count
  nothing; anything else counts one. A list written as a prop arrives as one element, never an array, so
  this is the way to count it.

#### Services and layers

```tsx
const Counter = Effect.fn("Counter")(function* (props: { readonly label: string }) {
  const count = yield* SubscriptionRef.make(0)

  return {
    label: props.label,
    count: Reactive.fromRef(count),
    onAdd: SubscriptionRef.update(count, (n) => n + 1),
  }
}, Effect.map(CounterView))
```

(`packages/spar/test/effectComponents.test.tsx`)

It is written as a tag like any other, `<Counter label="apples" />`, and runs with the services of
the Effect whose view it is written in, so `Effect.provide` on that Effect gives them to its
children too. With nothing to build, use `Effect.sync(() => <jsx />)`: JSX given to `Effect.succeed`
is made before the Effect runs, and the build refuses it. One that can still fail is refused as a tag by its type. The services it needs are
checked by the build, as above.

A layer given with `Effect.provide` closes when the component has been built. Use
`View.provide(layer)(Component)`, which keeps it open for as long as the component is mounted.

#### A component that draws itself

A folder tree: each row lists a row for each folder inside it. Write the component's type out
(`View.Mountable<Props>`), because TypeScript cannot work out a type that refers to itself. Each
row has its own UI state, kept under its key, so closing a folder and opening it again starts its
children closed.

```tsx
export const FolderRow: View.Mountable<{ readonly folder: Reactive.Reactive<Folder> }> = Effect.fn(
  "FolderRow",
)(
  function* ({ folder }: { readonly folder: Reactive.Reactive<Folder> }) {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const rows: Element = yield* pipe(
      Reactive.map(folder, (now) => now.folders),
      Reactive.mapBy(nameOf, FolderRow, (inner) => ({ folder: inner })),
    )

    return {
      open,
      name: Reactive.map(folder, nameOf),
      empty: Reactive.map(folder, (now) => now.folders.length === 0),
      onToggle: UiState.update(open, (shown) => !shown),
      inside: yield* pipe(open, Reactive.when(Inside, { rows })),
    }
  },
  Effect.map((props) => (
    <li>
      <button
        type="button"
        aria-expanded={props.open}
        disabled={props.empty}
        onClick={props.onToggle}
      >
        {props.name}
      </button>
      {props.inside}
    </li>
  )),
)
```

(`packages/spar/test/folderTree.tsx`)

The Schema of a tree refers to itself too: `Schema.suspend` and a written-out type.

```tsx
export type Folder = { readonly name: string; readonly folders: ReadonlyArray<Folder> }
```

(`packages/spar/test/folderTree.tsx`)

### The render core

`spar/render` is the part of Spar that draws, with no stores, UI state, queries or router in it. A
component is an Effect of its view, reactive values come from a `SubscriptionRef`, a `Stream`, an
`Atom` or a service, and `mount(component, { target, layer })` puts it on a page. Everything else in
Spar is built around it. With it alone nothing names a change, so there is no log, no replay and no
devtools timeline.

| Entry                 | Who it is for                                                                  |
| --------------------- | ------------------------------------------------------------------------------ |
| `spar/render`         | An app: components, lists, events, `mount`.                                    |
| `spar/render/build/*` | Something built on it, such as a store: cells, places, actions, what happened. |
| `spar/render/host/*`  | What owns a page: the DOM, hydration, the inspector.                           |

Spar's own stores, UI state, queries, forms and outbox use the first two and nothing else. A store
of your own can do the same:

```tsx
class Tallies extends Context.Service<Tallies, Tally>()("test/ownStore/Tallies") {
  static readonly layer = Layer.sync(Tallies, () => {
    const count = Cell.make(0)

    return Tallies.of({
      count: fromCell(count),
      added: Effect.andThen(
        Effect.sync(() => count.write(count.read() + 1)),
        Timeline.note("command", "added", () => count.read()),
      ),
    })
  })
}
```

(`packages/spar/test/ownStore.test.tsx`)

### View

What a component can be wrapped in. Each takes a component and gives back one.

| Function                                    | What it does                                                                                                                                                                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `View.recover(ErrorSchema, ErrorComponent)` | Handles one tagged error with a component and removes it from the type.                                                                                                                                                  |
| `View.pending(Placeholder)`                 | Shows a placeholder until the component's Effect finishes. Needs errors handled first.                                                                                                                                   |
| `View.SlowAfter`                            | How many milliseconds a component's Effect may take before it is reported as `SPAR_COMPONENT_WAITED` (16). Provide a larger number for slow devices. `spar/testing`'s `mount` sets `Infinity` unless a test provides it. |
| `View.split(Placeholder, load)`             | A component whose code is imported when it is first shown; the placeholder takes the same props.                                                                                                                         |
| `View.crash(Fallback)`                      | Shows a fallback if the component's Effect dies, and reports it.                                                                                                                                                         |
| `View.mapProps(f)`                          | Changes the props a component takes.                                                                                                                                                                                     |
| `View.branch(test, Other)`                  | Mounts `Other` instead when `test(props)` holds.                                                                                                                                                                         |
| `View.provide(layer)`                       | Gives a component services of its own, for as long as it is mounted.                                                                                                                                                     |
| `View.portal`                               | Mounts the component in a layer above the app.                                                                                                                                                                           |

```tsx
export const AgentPage = pipe(
  Effect.fn("AgentPage")(
    function* ({ id }: { readonly id: string }) {
      const router = yield* Router.Router

      return { home: router.link(home, {}), ...(yield* agentNamed(id)) }
    },
    Effect.map(
      View.of((props) => (
        <section>
          <p>
            <a
              href={props.home.href}
              onClick={props.home.onClick}
              onPointerenter={props.home.onIntent}
              onFocus={props.home.onIntent}
            >
              All agents
            </a>
          </p>
          <h1>{props.agent.name}</h1>
          <dl>
            <dt>Status</dt>
            <dd>{props.agent.status}</dd>
            <dt>Project</dt>
            <dd>{props.project}</dd>
            <dt>Tags</dt>
            <dd>{tagsText(props.agent)}</dd>
          </dl>
          <ServerRecord name={props.agentName} />
          <Notes id="agent-note" title="Notes on this agent" />
          <button type="button" class="spar-button spar-quiet" onClick={props.onPin}>
            {props.agent.pinned ? "Unpin" : "Pin to the top"}
          </button>
        </section>
      )),
    ),
  ),
  View.recover(AgentNotFound, AgentMissingView),
  View.pending(AgentLoadingView),
)
```

(`apps/sidebar/src/AgentPage.tsx`)

### Props

A component's props are declared as a record of Schemas. Plain data uses `Schema` as it is; what is
not data has a Schema of its own kind:

| Schema                                                           | A prop that is                                                                                              |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `Props.Reactive(schema)`                                         | a reactive value of that type                                                                               |
| `Props.State(schema)`                                            | UI state the view may also set                                                                              |
| `Props.Action`                                                   | something to run from a handler: an Effect (which may return the action to run next), a UI write, or a list |
| `Props.Handler("keydown")`, `Props.Handler("input", "textarea")` | a handler for that event, on that element when named                                                        |
| `Props.Callback(schema)`                                         | a function from a value to an action                                                                        |
| `Props.Element`, `Props.Handle`                                  | an element to place, a handle to an element                                                                 |
| `Form.Field(schema)`, `Router.Link`, `Overlay.Placement`         | a form field, a link, where an overlay sits                                                                 |

On an Effect component the props are a TypeScript type, and `Props.of` adds their Schemas as a step
of `Effect.fn`. It is optional. With it the inspector and the MCP tools show each prop by its Schema;
without it, the props that are plain JSON as they are. A Schema that is not of the props does not
compile. What crosses a boundary always has one: store and UI state, query answers, route params.

A plain view takes them in `Props.view({ ... })(({ label }) => <b>{label}</b>)`, which is where its
props' types come from. Every public component of `@spar/ui` gives its props Schemas.

```tsx
const Typed = Effect.fn("Typed")(
  function* (props: {
    readonly at: number
    readonly item: Live.Reactive<string>
    readonly onPick: Effect.Effect<void>
  }) {
    return yield* Effect.succeed(props)
  },
  Effect.map(({ item, onPick }) => <button onClick={onPick}>{item}</button>),
  Props.of({
    at: Schema.FiniteFromString,
    item: Props.Reactive(Schema.String),
    onPick: Props.Action,
  }),
  Component.using(["Clock"]),
)
```

(`packages/spar/test/inspectEffect.test.tsx`)

For a type of your own, `Schema.declare(guard)` is a prop kind like any other. The inspector and
the MCP tools show each prop as plain JSON where its Schema can encode it.

### Markup

`Markup.trusted(html)` marks a string of HTML as safe to put on the page, and the `markup` attribute
puts it in an element: `<article markup={body} />`, where `body` is a `Markup` or a reactive one.
A view declares such a prop as `Markup.Markup`, or `Props.Reactive(Markup.Markup)`. The element
has no other children. It is drawn the same on the server, and hydrating keeps the nodes the
server sent. Use it for HTML you made yourself, such as rendered markdown; never for text a user
typed.

### Part

A part is what one element needs to take part in a behaviour: attributes, a ref and handlers, never
looks. `Part.make({ ... })` makes one, in an Effect that a component yields, and an element takes it
with `use`:

```tsx
const menu = Effect.fnUntraced(function* () {
  const anchor = yield* Handle.make

  return {
    anchor,
    trigger: Part.make({
      ref: anchor,
      "aria-describedby": "menu",
      "aria-haspopup": "menu",
      type: "button",
      title: "from the part",
      style: { top: "1px", left: "2px" },
      onClick: Events.prevent(() => note("menu")),
    }),
  }
})
```

(`packages/spar/test/parts.test.tsx`)

`<button use={menu.trigger} class="mine" onClick={mine}>`, or several, `use={[tip.trigger, menu.trigger]}`.
They are joined, on the page and the server:

- every handler runs, in order, the element's own last, and every ref attaches;
- `aria-describedby`, `aria-labelledby`, `aria-controls` and the like hold what all of them say;
- any other attribute is the element's own if it sets it, and the parts' if not. Two parts that set one
  differently die (`SPAR_PARTS_DISAGREE`).

`Part.host(tag, run)` is for a library that draws into an element of its own: a canvas, a map, an editor. It
is yielded in a component and gives a part that only that element takes:

```tsx
const painting = (spot: Reactive.Reactive<Spot>) =>
  Effect.fnUntraced(function* (canvas: HTMLCanvasElement) {
    const context = yield* Effect.acquireRelease(
      Effect.sync(() => canvas.getContext("2d")),
      (held) => Effect.sync(() => held?.reset()),
    )
    if (context === null) return

    yield* Stream.runForEach(spot.changes, (now) => drawn(context, now))
  })
```

(`apps/stories/src/HostStories.tsx`)

```tsx
export const HostStory = Effect.fn("HostStory")(
  function* () {
    const x = yield* UiState.make("x", Schema.Int, 10)
    const size = yield* UiState.make("size", Schema.Int, 20)
    const both = yield* Reactive.zip(x, size)
    const spot = Reactive.map(both, ([left, side]) => ({ x: left, size: side }))
    const shown = yield* UiState.make("shown", Schema.Boolean, true)
    const onMove: Action = UiState.update(x, (now) => now + 60)

    return {
      canvas: yield* Part.host("canvas", painting(spot)),
      shown: UiState.value(shown),
      onMove,
      onFlip: UiState.update(shown, (now) => !now),
    }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Host</h1>
        {props.shown ? (
          <canvas use={props.canvas} role="img" aria-label="A square" width={200} height={100} />
        ) : null}
        <p>
          <button type="button" class="spar-button" onClick={props.onMove}>
            Move
          </button>{" "}
          <button type="button" class="spar-button" onClick={props.onFlip}>
            Show or hide
          </button>
        </p>
      </section>
    )),
  ),
)
```

(`apps/stories/src/HostStories.tsx`)

- `run` is handed the element, with its type, once it is on the page, and has the component's services. It
  runs in a scope that closes when the element leaves or the component does, so what it acquires is
  released. An element that comes back is handed over again.
- What drives the library is data: `run` follows a Reactive by its `changes`. What the library says back is
  written as UI state or a command.
- Nothing else reaches the element. A view holds only the part, and a `ref` takes a Handle, never a
  function. Give the element no children: they are the library's.
- What `run` dies of is reported as its component's, and the rest of the page stays. A server never runs it.

Two spreads on one element are refused by the build (`SPAR_TWO_SPREADS`), because the second silently
replaces what both have. So is a spread after a handler, a ref or a `use`
(`SPAR_SPREAD_AFTER_HANDLER`); a spread before them leaves them as written. A part given as a component's prop has the Schema `Part.Part`.

A plain view may build a part from its props, `use={partOf({ pressed, onToggle })}`, and it is followed as they
change. It may not gain an attribute it did not start with (`SPAR_PART_GREW`): give it as `null`.

`Part.forInput({ ... })` makes a part that only an `<input>` takes: its handlers are given an input, and the
text it is bound to has to be UI state or a form's field, as an input's own has (`Part.InputPart`). `Part.forSelect` is the same for a `<select>` (`Part.SelectPart`).

### Reactive

A `Reactive<A>` is a value that changes: `get` reads it and `changes` is a stream that starts with
the current value.

| Function                                                 | What it does                                                          |
| -------------------------------------------------------- | --------------------------------------------------------------------- |
| `Reactive.map(reactive, f)`                              | A derived value.                                                      |
| `Reactive.zip(a, b)`                                     | Both values as a pair (an Effect, scoped to the component).           |
| `Reactive.mapBy(key, Component, toProps)`                | A keyed list. `toProps(item, key)` gets each row's own reactive item. |
| `Reactive.when(Component, props)`                        | Mounts a component while a boolean is true.                           |
| `Reactive.fromStream(initial, stream)`                   | Any stream as a reactive value, owned by the scope.                   |
| `Reactive.fromAtom(atom)`                                | An Effect Atom, followed for as long as the scope is open.            |
| `Reactive.fromRef(ref)`                                  | A `SubscriptionRef`.                                                  |
| `Reactive.succeed(value)`, `Reactive.make(get, changes)` | Other ways to make one.                                               |

```tsx
export const Todos = Effect.fn("Todos")(
  function* () {
    const store = yield* TodoStore
    const draft = yield* UiState.make("draft", Schema.String, "")

    return {
      draft,
      todos: store.select.todos,
      remaining: store.select.remaining,
      onAdd: [
        Effect.flatMap(draft.get, (title) => store.commands.added({ title })),
        UiState.set(draft, ""),
      ],
      onReverse: store.commands.reversed(),
    }
  },
  Effect.map(
    View.of(({ draft, todos, remaining, onAdd, onReverse }) => (
      <section aria-label="Todos">
        <h2>Keyed list</h2>
        <input
          aria-label="New todo"
          placeholder="What needs doing?"
          value={draft}
          onInput={(event) => UiState.set(draft, event.currentTarget.value)}
        />
        <button onClick={onAdd}>Add todo</button>
        <button onClick={onReverse}>Reverse order</button>
        <ul aria-label="Todo list">
          {todos.map((todo) => (
            <TodoRow key={todo.id} todo={View.live(todo)} />
          ))}
        </ul>
        <p>
          <output aria-label="Remaining">{remaining}</output> left
        </p>
      </section>
    )),
  ),
)
```

(`apps/demo/src/todos/Todos.tsx`)

### UiState

`UiState.make(name, schema, initial)` in a component's Effect; `UiState.set(state, value)` and
`UiState.update(state, f)` as event handlers. A `UiState` is also a `Reactive`.

Every piece is kept in one tree, under its component's place: the names of the views from the root
down, with a row's key in brackets (`Board / Note[a]`), and a number when two share a place
(`Panel#2`). It is there while the component is mounted and gone when it leaves. The tree is
the same one state that stores live in, so the devtools and agents read, set and rewind UI state
through it. Give an app or a test its own with `State.layer`; a server render always has its own.
A handler that flips one is `onClick={UiState.update(open, (shown) => !shown)}`.

### Held

State that is a component's own, or its app's. `Held.make(name, schema, initial, given)` in a
component's Effect:

```tsx
const Counter = Effect.fn("Counter")(
  function* ({ name, given }: { readonly name: string; readonly given: Given }) {
    const held = yield* Held.make("count", Schema.Int, 1, given)

    return {
      name,
      count: held.value,
      onFive: held.ask(5, "press"),
      onMore: held.askWith((now) => now + 1, "key"),
    }
  },
  Effect.map(
    View.of((props) => (
      <section aria-label={props.name}>
        <output aria-label={`${props.name} count`}>{props.count}</output>
        <button onClick={props.onFive}>{`${props.name} five`}</button>
        <button onClick={props.onMore}>{`${props.name} more`}</button>
      </section>
    )),
  ),
)
```

(`packages/spar/test/held.test.tsx`)

- With `given` as `null` it is UI state, as `UiState.make` makes it, and each change is a `ui` entry in the
  log with why it was asked for.
- With `{ value, onAsk }` the value is the app's and the component can only ask for another:
  `onAsk(next, reason)` is the app's to act on, or not. Each ask is an `asked` entry in the log, with
  what was asked, why, and whether it was taken. The reason is an entry's `why` in both.

`Held.makeText(name, initial, given)` is the same for what is typed, with `held.text` for an input to be
bound to. What an app gives has to be UI state or a form's field.

`Held.drafted(draft, otherwise)` is the text of an input that shows what is being typed, and something an app
holds when nothing is: `draft` is UI state, `null` when there is none.

`held.value` is what the view follows, `held.ask(next, reason)` and `held.askWith(change, reason)` are
handlers. The reason is one of `Held.Reason`. The component is written once, for both.

A checkbox, radio, select, slider, colour or `details` bound to a Reactive shows what it is bound to: when
the app does not take a change, it is put back on the next frame, with the radios that moved with it.
One given a constant keeps what the user does, as in a plain form. A form's `reset` is not watched.

### Store

| Function                                                              | What it does                                                                                                                       |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `Store.Tag<Self>()(key, { state, initialState, actions, selectors })` | Defines a store as a service class.                                                                                                |
| `Store.selector(Schema, select)`                                      | One named reading of the state, with a Schema for what it gives. A plain function is a compile error.                              |
| `Store.action(Schema, reduce)`                                        | One action: a payload Schema and a pure reducer.                                                                                   |
| `Self.layer`                                                          | The store for the whole app: provide it where the app is mounted.                                                                  |
| `Self.layerFrom(effect)`                                              | The same, starting from what the Effect gives, such as data a server loaded.                                                       |
| `Self.layerSaved`                                                     | The same, saved after each command and read back on start (needs a `KeyValueStore`). Other tabs that save it are followed.         |
| `Self.with(component)`                                                | The store beside one component: mounting the result makes the store, and each place it is mounted has its own.                     |
| `Store.withRow(rows, index, row)`                                     | In a reducer, the rows with one replaced. A keyed list showing those rows then rewrites that row only, without walking the others. |

A store service has `state`, `select.<name>` and `commands.<name>(payload)`. Its state is a slot
in the one state, so every command is in the log and the trace with its payload, and the devtools
step and fork the whole app.

(`apps/sidebar/src/BoardStore.ts`)

#### Work that takes time

Work that takes time is a task of the store: `Store.task(payload, { result, run, finish, mode,
refuses })` in the store's `tasks`. `run` is the Effect, `finish` changes the state once with what
it returned, `mode` (`"switch"`, `"queue"`, `"concurrent"`) says what a second start does, and
`refuses` names the commands and tasks refused while it runs. The store gains `tasks.<name>(payload)`
to start it and `running.<name>`, a reactive boolean. What must survive a reload goes on an
`Outbox.channel` (`apps/sidebar/src/ResetCounterStore.ts`, `docs/state-and-server-data.md`).

`run` may use services. Whatever it needs, the store's layer needs too, so provide it there once,
not inside `run`:

```ts
class Priced extends Store.Tag<Priced>()("test/Priced", {
  state: State,
  initialState,
  actions: counting,
  selectors,
  tasks: {
    priced: Store.task(Schema.Void, {
      result: Schema.Finite,
      run: (_: void, state: State) =>
        Effect.flatMap(Pricing, (pricing) => pricing.priceOf(state.count)),
      finish: (state: State, price: number): State => ({ ...state, count: price }),
      mode: "switch",
    }),
  },
}) {}
```

(`packages/spar/test/tasks.test.ts`)

```ts
const pricing = Layer.succeed(Pricing, { priceOf: (count) => Effect.succeed(count * 100 + 7) })
```

(`packages/spar/test/tasks.test.ts`)

`Priced.layer` needs `Pricing`, and the type check says so until it is given:
`Priced.layer.pipe(Layer.provide(pricing))`. A real app provides its server client the same way.

#### A store beside its view

```tsx
import { Effect, Schema } from "effect"
import { Events, Form, Store, View } from "spar"
import { SubmitButton, TextField } from "@spar/ui"

const Note = Schema.Struct({ id: Schema.Int, text: Schema.String })

type Note = typeof Note.Type

const State = Schema.Struct({ notes: Schema.Array(Note) })

type State = typeof State.Type

const counted = (state: State): string =>
  state.notes.length === 1 ? "1 note" : `${state.notes.length} notes`

export class NotesStore extends Store.Tag<NotesStore>()("sidebar/Notes", {
  state: State,
  initialState: { notes: [] },
  actions: {
    added: Store.action(Schema.String, (state: State, text) => ({
      notes: [...state.notes, { id: state.notes.length + 1, text }],
    })),
  },
  selectors: {
    notes: Store.selector(Schema.Array(Note), (state: State) => state.notes),
    count: Store.selector(Schema.String, counted),
  },
}) {}

const Draft = Schema.Struct({
  text: Schema.String.check(Schema.makeFilter((text) => text.trim().length > 0 || "Write a note")),
})

const drafting = (onAdd: (text: string) => Effect.Effect<void>) =>
  Effect.map(Form.make(Draft, { text: "" }), (form) => ({
    field: form.field("text"),
    busy: form.submitting,
    onSubmit: form.submitThen(({ text }) => onAdd(text.trim()), form.reset),
  }))

const NotesPanel = Effect.fn("NotesPanel")(
  function* ({ id, title }: { readonly id: string; readonly title: string }) {
    const store = yield* NotesStore

    return {
      id,
      title,
      count: store.select.count,
      notes: store.select.notes,
      ...(yield* drafting(store.commands.added)),
    }
  },
  Effect.map(
    View.of((props) => (
      <section class="notes" aria-label={props.title}>
        <h2>{props.title}</h2>
        <p>
          <output aria-label={`${props.title} count`}>{props.count}</output>
        </p>
        <ul>
          {props.notes.map((note) => (
            <li key={note.id}>{note.text}</li>
          ))}
        </ul>
        <form aria-label={`Add to ${props.title}`} onSubmit={Events.prevent(props.onSubmit)}>
          <TextField
            id={props.id}
            label="Note"
            hint={`Kept in ${props.title}`}
            type="text"
            field={props.field}
          />
          <SubmitButton label="Add note" busy={props.busy} />
        </form>
      </section>
    )),
  ),
)

export const Notes = NotesStore.with(NotesPanel)
```

(`apps/sidebar/src/Notes.tsx`)

`Notes` is one unit: mount it anywhere with `<Notes id="..." title="..." />` and nothing is wired at the
app root. The store is made when the unit mounts and closed when it unmounts. Its key is the
store's key and the place it is mounted (`sidebar/Notes @ ShellView / NotesView`), a second one
beside it is numbered (`... NotesView#2`), and it registers with the devtools like every other
store, so its actions are in the one log and it rewinds and forks with the rest. Underneath it is
the same model, view, update as an app-wide store: one definition, pure reducers, every change an
action. (`apps/sidebar/src/Notes.tsx`)

The build refuses any other way to hold state in app code (rule `state-only-through-spar`):
`Ref.make`, `SubscriptionRef.make` and their relatives, `let` and `var`. Code under a `server/`
folder is not page state and is left alone, and so is anything outside the Vite root of the app
being built: another workspace package the app reaches is that package's business.

#### Several tabs

A store placed with `TheStore.layerSaved` saves its state on the device in the same step as each
command, so a reload or a close straight after a click loses nothing, and it starts from what was
saved. It saves under `spar/state/<store key>`; give the definition `savedAs: "chat-room.v1"` to
save under a key of your own (a versioned key, one older code already reads, or a spec's name). Provide `Tabs.layerBrowser` in a browser and every open tab shows the same saved store: after
saving, a tab tells the others, and each reads the saved state again (on the broadcast message and
on the browser's own storage event, whichever arrives once the new value is visible). Two tabs that
write at the same moment end on whichever saved last. Without the layer a store behaves as if it
were the only tab.

### Outbox

`Outbox.Outbox.layer` (or `layerWith({ maxAttempts, attemptTimeout })`) needs a `KeyValueStore`.
Provide `Outbox.layerBrowser` in a browser: it follows the connection, lets one tab send
on each channel, and tells other tabs when something was added. Provide it to the app: what is provided to a
component's Effect is closed when that Effect has run. The service has `pending`, `dead`, `retry(key)` and
`discard(key)`.

### Events

| Function                                                             | What it does                                                             |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `Events.onDocument(type, handler)`, `Events.onWindow(type, handler)` | A typed handler outside one element, in a component's scope.             |
| `Events.fromDocument(type)`, `Events.fromWindow(type)`               | The same events as streams.                                              |
| `Events.prevent(handler)`, `Events.stop(handler)`                    | A handler that prevents the default or stops propagation, synchronously. |
| `Events.online`, `Events.visible`, `Events.mediaQuery(query)`        | Reactive values for the connection, tab visibility and a media query.    |
| `Events.title(text)`                                                 | Keeps the document's title in step with a reactive value while mounted.  |

`Events.onWindow(type, handler, { capture: true })` hears the event on its way down, before the
focused element does. It exists for key sequences (G then S), where the window must keep the second
key from the element that would also act on it. The handler decides from state it holds, and an
action with no waiting in it runs while the event is still being sent, so
`Effect.map(pending.get, (before) => before === "g" ? [Effect.sync(() => event.stopPropagation()), go] : [])`
stops the key in time.

Event props are `on` plus the DOM event name capitalised: `onClick`, `onKeydown`, `onPointerdown`.

### Handle

`Handle.make` in a component's Effect, `ref={handle}` on an element, then `Handle.focus(handle)`,
`Handle.focusInPlace(handle)` (focus without scrolling the page, as the router does after going
back), `Handle.scrollIntoView(handle)` or `Handle.measure(handle)`.

`Handle.measure(handle)` is an `Effect<Option<Box>>`: `Option.none()` while nothing is attached,
and a `Box` is `{ x, y, width, height }` in pixels, not a DOMRect (there is no `top`, `left`,
`right` or `bottom`; the bottom edge is `y + height`). Read it with `Option.match` or
`Option.map(box => box.y + box.height)`.

`Handle.size(handle)`, yielded in a component, is a `Reactive<Size>` that follows the element as it
or its content resizes: `{ width, height, scrollWidth, scrollHeight }`, the visible size and the
size of what is inside, all zero until something is attached. It watches the element and each of
its children (children added later too) with a `ResizeObserver`, and stops when the component
goes. It exists because `measure` reads once: a scroll area sizes its thumbs from how much of its
content shows, and that changes as the window or the content does.

`Handle.trapFocus(handle, active)`, yielded in a component, keeps focus inside the element while
`active` is true: each time it turns on it focuses, unless focus is already inside, an element marked
`data-autofocus`, else the first tabbable, else the first focusable, else the element itself
(given `tabindex="-1"` when it has none), and Tab and Shift+Tab wrap at its edges. While off it does
nothing. It exists because a trap in place, with no overlay, inert page or Escape (a form step, a
panel), has to search content the component does not own, and only Spar reaches the page.
`Overlay.modal` uses the same trap on its layer.

`Handle.select(handle, start, end?)` sets the selection of a text field or textarea; leave out `end`
to place the caret at `start`. It exists because writing a bound value moves the browser's caret to
the end, so an action that inserts text into the middle of a field (a mention, a slash command)
puts the caret back after it: `[UiState.set(draft, next), Handle.select(field, at)]`. It does not
focus the field, and on an element without a text selection (a checkbox, a button) it does nothing.

### Form

```tsx
const ProjectForm = Effect.fn("ProjectForm")(
  function* ({ onClose }: FormProps) {
    const store = yield* BoardStore
    const form = yield* Form.make(Named, { name: "" })

    return {
      id: "project-name",
      label: "Project name",
      hint: "Agents can be moved into it afterwards",
      action: "Add project",
      field: form.field("name"),
      busy: form.submitting,
      onSubmit: form.submitThen(
        ({ name }) => store.commands.spaceAdded({ name: name.trim() }),
        onClose,
      ),
    }
  },
  Effect.map(View.of(NameFormView)),
)
```

(`apps/sidebar/src/Sidebar.tsx`)

A form's values, which fields have been left, whether a submit was tried and what the server
rejected are the component's UI state, under a name such as `form (name)`. So typing, leaving a
field and a refused submit are entries in the log, and rewinding puts a form back as it was.
Whether a send is in flight (`submitting`) is not kept there: going back to a moment does not
restart a send.

A text input's or textarea's `value` takes a plain string, UI state, or a form field's value, and
nothing else: binding it to a store selector or a query's data is a type error, because whatever
changes that value would replace what is being typed. A hidden input, and a textarea marked
`readOnly`, can show any reactive value.

`Form.text(field)` and `Form.checkbox(field)` are the props to spread on an input. A field's problem
shows once the field has been left or a submit was tried. Fail the submit Effect with
`new Form.Rejected({ message, fields })` to put a server's messages on their fields.
`form.submitThen(onValid, onDone)` also runs an action (closing a dialog, clearing the form) once
the submit has worked, and not when the input was invalid or the server refused it.

(`apps/sidebar/src/Sidebar.tsx`, `packages/spar/test/form.test.ts`)

### Router

```ts
import { Schema } from "effect"
import { Router } from "spar"

export const home = Router.route("/")

export const agentRoute = Router.route("/agents/:id", Schema.Struct({ id: Schema.String }))
```

(`apps/sidebar/src/routes.ts`)

```tsx
const pages = Router.outlet({
  routes: [
    Router.on(home, EmptyPageView),
    Router.on(agentRoute, AgentPage),
    Router.live(
      orgRoute,
      View.split(DeepLoadingView, () =>
        import("./DeepPage.tsx").then((module) => module.OrgSegment),
      ),
    ),
  ],
  otherwise: MissingPageView,
})
```

(`apps/sidebar/src/Shell.tsx`)

`Router.route(path, Schema)` decodes path and query params with a Schema. A path with `:params` cannot be declared without one, and the Schema must have every param the path names. A path ending in `/*` is a
layout that stays mounted while inner pages change. `Router.under(parent, path, Schema)` declares a route inside such a layout: the path is added to the parent's, and the Schema must carry every param of the whole path. The service has `location`, `go(route, params)`,
`replace`, `back`, `link(route, params)` and `followLinks`, a click handler for a container of
links you did not write as JSX (trusted markup), which follows links to this site in place.
`Router.focusOnChange(handle)` moves focus after a
navigation. `Router.live(route, Page)` keeps the page mounted while only the query changes and
gives it `params` as a reactive value, where `Router.on` mounts a fresh page for every change. In
a browser, a new page starts at the top and going back or forward puts the page where it was
scrolled to, waiting for late content for up to two seconds. `Router.focusOnChange(handle)` moves
focus to the page on every navigation; after a link it lets the browser bring the page into view,
and after back or forward it leaves the scroll position alone. Layers: `Router.Router.layerBrowser` and `Router.Router.layerMemory(url)`.

(`apps/sidebar/src/Shell.ts`, `packages/spar/test/router.test.ts`)

### Overlay

Inside a component wrapped in `View.portal`: `Overlay.modal({ onDismiss, initialFocus? })` makes
everything beneath inert, locks scrolling, keeps Tab inside with the same trap as `Handle.trapFocus`,
dismisses on Escape and returns focus. Without `initialFocus` it focuses as that trap does (an element
marked `data-autofocus`, else the first tabbable, else the first focusable, else the layer);
`onDismiss` is an action, or a function that is told `"escape"` or `"outside"`;
`Overlay.initialFocus(handle)` focuses something once the layer is on the page, and leaves focus alone
if it is already inside; `Overlay.dismissable({ onDismiss, anchor? })` is for menus; `Overlay.position(anchor, side?)` gives styles
that place the layer by its anchor: below it or above, whichever has more room, from the left edge
or the right, never past the edge of the window, and no taller than the room there is. With `"beside"` it is to the right of its anchor or the left, from the
anchor's top down or its bottom up, by the same rule. A press in a layer above one is not outside it.

### On a server

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Server
  B->>S: ask for page
  Note over S: run component
  Note over S: wait for data
  S-->>B: finished HTML
  Note over B: page is readable
  B->>S: ask for script
  Note over B: keep the nodes
  Note over B: attach listeners
```

`Server.render(Component, { layer })` runs the same component on a server, drawn by the
`Renderer.html` its layer gives, and gives its HTML and the state it drew from: each store's state encoded by its Schema, the UI state tree, and the
trace of the render. `Server.renderToString` gives only the HTML. `Server.renderInPieces` sends the page as first drawn and then, as each query's data lands, that data and the finished HTML of each component it changed, put in place between that component's marks (`docs/routing-and-data.md`). Loading parts (`View.pending`)
are waited for, so the page arrives complete; overlays are left out; `Events` values take their
resting values (online, visible, no media query matching) and window listeners are not attached.

There are no directives. The component is the same in both places, and the layers it is given
decide where its data comes from. On the server a store starts from data loaded there,
`Self.layerFrom(load)`, and a service reads the database directly. In the browser the same store
is `Self.layer`, which starts from the state the server sent, and the same service asks over
the network.

`Server.renderToStream(Component, { layer, open, close, end })` sends the document in parts:
`open` at once, before anything is drawn, then the page, `close`, the state as a
`<script type="application/json" id="spar-state">`, and `end`. `Server.stateScript(state)` is that
script on its own.

In the browser, `App.hydrate(Component, { target, layer })` takes the page over instead of
building it again: it keeps the server's nodes, attaches listeners and bindings to them, and
repairs whatever does not match what the component would have drawn. It reads the state script,
so stores and UI state start where the server left them, and its span `App.hydrate` is a child of
the server's `Server.render`: the render and the takeover are one trace. While it takes over,
loading parts are waited for as on the server, so nothing flickers back to a placeholder.
`App.mount` and `App.hydrate` both take `shown`, an effect run once the first picture is up.

(`apps/ssr`: `server/layers.ts` and `src/client.ts` are the two sets of layers.)

### One application, front to back

Every DOM handler runs in a span named `on <event>`, the root of a trace. What it causes stays in
that trace: the store command (`<store>/<action>`), what the outbox saves and later sends, even
after a restart (`Outbox.persist`, `Outbox.deliver`), navigation (`Router.go`), each component
that mounts because of it (a span with the view's name), and each call to the backend. Calls go
through Effect RPC, which carries the trace to the server, so the backend's spans are children of
the page's.

The contract is shared: an `RpcGroup` whose payloads, results and failures are Schemas. A failure
named in the contract is in the calling component's error type, so a component that calls the
backend and does not `View.recover` it cannot be mounted.

`spar/devtools/spans` is a span buffer for either side: `Spans.layer()` wraps whatever tracer is
installed and keeps the newest spans; `SpanBuffer.ofTrace(id)` and `recent()` give them as plain
data. `spar/devtools/span-routes` has `route` (`GET /spans/:traceId`) and `recentRoute`
(`GET /spans`) for an Effect HTTP server.

(`apps/sidebar`: `src/api.ts` is the contract, `server/handlers.ts` and `scripts/backend.ts` the
backend; `bun run backend` serves the app with it, and `bun run traced` follows one trace through
both in a real browser.)

### Query

Server data lives in a store. `Query.Tag` declares one: it is a `Store.Tag` underneath, so it is
in the log, the devtools and the traces like any other.

| Function                                                                       | What it does                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Query.Tag<Self>()(key, { input, success, failure, load, staleAfter, retry })` | Declares the query: Schemas for its input, what it loads and how it fails, `load(input)`, how long an answer stays fresh (500 ms unless set; `"0 millis"` asks again every time), and a schedule to try again on before it counts as failed.                               |
| `Self.ask(input)`                                                              | Declares, in a component's Effect, that this input is needed. Returns a handle at once.                                                                                                                                                                                    |
| `Self.read(input)`                                                             | The loaded value for an input, or null. For another store's after-effect.                                                                                                                                                                                                  |
| `Self.live`                                                                    | Its layer, for the whole app.                                                                                                                                                                                                                                              |
| `Self.beside(component)`                                                       | The query beside one component, as `.with` does for a store.                                                                                                                                                                                                               |
| `Self.invalidate`                                                              | An Effect: load again what a component is using. What none is using is loaded when it is next asked for. What is loading now is loaded once more after it, so what was saved meanwhile is seen. From the query's own load it is refused (`SPAR_QUERY_INVALIDATES_ITSELF`). |
| `Self.patch(input, change)`                                                    | An Effect: change the loaded value for `input` at once. `Self.sending` pairs it with a send; use it alone for a change that is not sent.                                                                                                                                   |
| `Self.sending(channel, payload, { input, patch, send })`                       | An optimistic update, declared once in a layer. Returns `(payload) => Effect`: it patches the value for `input(payload)` at once and queues `send` in the outbox, and the query loads again when the send succeeds or the outbox gives up.                                 |

`ask` takes a plain value, a reactive value, or a reactive `Option` (`Schema.Void` as the input
means no argument). The handle has `result` and `refetch`. `result` is a reactive
`AsyncResult` from `effect/reactivity`: `Initial` while the input is none or nothing has loaded,
`Success` with the value, `Failure` with the typed error (and that input's last success, if any), each with
`waiting: true` while a request runs. While a new input loads, `result` stays the last `Success`,
marked `waiting`, so paging never blanks. Three readers turn a handle into what a view shows.
`Query.shown(handle, { loading, failed, loaded })` maps every state, a failure included. Give it
`stale(value, error)` too to keep showing what was loaded when a later load fails.
`Query.valueOr(handle, (error) => fallback)` is the value, with the fallback in place of a
failure. `Query.valueOf(handle)` is the value alone, and takes only a query whose failure is
`Schema.Never`: given one that can fail it does not compile (SPAR_UNHANDLED_FAILURE), since the
failure would show as nothing. Reading `result` by hand stays possible, and is not checked. It asks again
when the input changes; an input that is still fresh is a cache hit. One request runs for each
input at a time (a second is not sent) and an answer to an earlier request is ignored. Because
nothing awaits in a component's Effect, every query declared in a tree starts in the same pass,
and a query whose input comes from another query's value waits only for that value.
While a component is using it, a query asks again for what has gone stale when the tab is shown
again or the connection comes back. Data already there is served with a short span that links to
the trace that loaded it. An entry no component is using is released, then dropped after `dropAfter` (5 minutes unless
set); over `keepAtMost` entries (100 unless set) the longest unused are dropped at once. An entry
in use is never dropped. `refetchEvery: "3 seconds"` asks again on a timer while any component uses
an input and the page is shown, and `refetchWhile: (value) => boolean` only while the last value
says so, or nothing has loaded yet. A load that gives the same object as the last one, or one with an equal
`revision: (value) => string | number`, is not decoded again: it is logged as `confirmed`, without the value,
and what `Query.shown`, `valueOf`, `valueOr` and `pages` give stays the same object. `result` still says it
waits and when it loaded. The revision has to change whenever the value does. `Self.pages({ first, next })` reads a list a page at a time: `pages`,
`loading`, `failed`, `more` and `loadMore`. (`apps/sidebar/src/People.ts`, `docs/state-and-server-data.md`)

### Backend

Every call to a backend goes through one client, so each is a span in the trace and an entry in
the log.

| Function                    | What it does                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `Backend.layer`             | The `HttpClient` of the app. Each request is noted in the log as a `call` with the trace it belongs to.       |
| `Backend.layerFrom(client)` | The same over another `HttpClient` layer (a test double, a client with a base address).                       |
| `Backend.rpc(group, url)`   | A client for an Effect RPC group over that `HttpClient`. This is the blessed way to talk to your own backend. |
| `Backend.layerTelemetry`    | A client for telemetry exporters. It is deliberately not logged, or each export would log itself.             |
| `Backend.beacon(url, body)` | `navigator.sendBeacon`, for what must still be sent as the page goes away.                                    |

How the other ways fit:

- **Effect RPC** is the one to use for a backend you own: the contract, its errors and the trace
  context are shared, and an error the component does not handle is a compile error.
- **Effect HttpApi** clients and **hand-written JSON calls** take `HttpClient.HttpClient` from
  context. Provide `Backend.layer` and they are logged and traced like RPC.
- **Generated OpenAPI clients** fit when they are built on an Effect `HttpClient`. Ones that call
  `fetch` themselves are refused.
- **tRPC, axios, ky, got, superagent, graphql-request, openapi-fetch, Apollo, socket.io-client**,
  and plain `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon` and
  `FetchHttpClient.layer` are refused by the build (rule `backend-only-through-spar`). Port a tRPC
  router to an RPC group.

(`apps/sidebar/src/server/Server.ts`, `apps/sidebar/src/main.ts`)

A WebSocket goes through `Backend.layerSocket(url)`, which gives Effect's `Socket` service: what
it sends and receives is in the log as calls, a batch of frames at a time. `Backend.heard(url,
socket)` does the same for a socket made another way. The build refuses `new WebSocket` and
`Socket.makeWebSocket` in app code.

For a backend that serves its RPC group only over a WebSocket, `Backend.rpcSocket(group, socket)`
is the client: give it the socket from `Backend.socket(url)` (or `heard`), and each call's frames are
in the log the same way. It speaks JSON frames, as Effect's socket RPC server does by default,
and reconnects after a dropped connection. `Backend.rpc` stays the way over HTTP.

### Timeline

`Timeline.note(kind, name, detail)` reports something that happened to whoever is recording; with
nobody recording it does nothing. Store commands, `UiState.set` and `update`, and route changes
report themselves; use it for data arriving from a server. Each note carries the trace and span it
happened in.

### Diagnostics

`Diagnostics.all` lists every `SPAR_` code with its kind (build, run, types or tools),
what happened and the fix; `Diagnostics.text(code, { said, in, at })` formats one report in the
agent format. It is also importable as `spar/diagnostics`, the same list is written to
`packages/spar/diagnostics.json`, and the reference page is
[Diagnostics](diagnostics.md). Tools that read Spar's output (an agent, a CI step) match on the
code.

### Devtools

The devtools are not part of an app. In development the Vite plugin adds them:

```ts
import { sparDevtools } from "spar/devtools/vite"
import { sparJsx } from "spar/transform/vite"
import { defineConfig } from "vite"

const backend = process.env["SIDEBAR_BACKEND"]

const backends = backend === undefined ? [] : [backend]

const servedByBackend = {
  name: "sidebar-backend",
  apply: "serve",
  transformIndexHtml: () =>
    backends.map(() => ({
      tag: "meta",
      attrs: { name: "sidebar-backend", content: "/rpc" },
      injectTo: "head",
    })),
} as const

export default defineConfig({
  plugins: [sparJsx, sparDevtools({ backends }), servedByBackend],
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  server: {
    host: "127.0.0.1",
    port: 4181,
    proxy: Object.fromEntries(backends.map((target) => ["/rpc", target])),
  },
})
```

(`apps/sidebar/vite.config.ts`)

It only acts on the dev server. A production build carries no devtools code at all
(`apps/sidebar` checks its own build for that as part of `check`). `backends` are the servers
that expose `GET /spans/:traceId`; leave it out when there is none.

What the tools show, docked at the corner of the page:

- **Inspector.** Pick a component on the page: it is outlined as you move over it, and picking it
  shows its place in the tree, the props its view receives as plain values (reactive ones as they
  are now, and the store selector each comes from), its UI state, the services its Effect uses,
  the failures it recovers from, and a list of what changed in it after each action.
- **Everything that happened.** One log of store commands, UI state changes, route changes and
  data arriving and backend calls, in order, each with its trace id. Jump to any moment, step
  earlier and later, or go back to now; the whole app, stores and UI state together, shows that
  moment, and stepping opens the trace of the moment stepped to. From the keyboard, with Alt and
  Shift held: ← and → step, End goes back to now, L shows or hides the lanes, and D opens or
  closes the panel. None of these is a key an app is likely to want.
- **Cause and effect.** The moment being shown lists every moment in its trace, in order: the
  press or route change that started it, then each command, task, request, refusal and answer it
  led to. Each one jumps there, so a task's start links to how it finished or why it was refused.
- **Fork.** "Fork from here" carries the running program on from the moment being shown, in a new
  branch, and keeps the original. The Branches list switches between them. A fork lives in the
  page: a saved store's saved state is not rewritten, so a reload returns to what was saved.
- **Trace.** Any moment opens as a waterfall of its spans: the page's and the backends' on one
  time line, nested by parent, with how long each took and the failed ones marked.
- **Stores.** Each store's actions and state, with Back, Forward, Live and Go to; export a log as
  JSON text, or paste one and load it to see where it leads without touching the live state. When
  the app has an outbox: how many items are waiting, and what could not be sent, each with Retry
  and Discard.

An app can also include the stores panel on purpose: provide `Devtools.layer` (from
`spar/devtools`) to its store layers and mount `Devtools.Panel`.

#### For agents

`bun run --cwd packages/devtools-mcp start` runs a small server on 127.0.0.1:4188 (set
`SPAR_DEVTOOLS_PORT` to change it). An app that provides
`DevtoolsLink.layer({ url })` from `@spar/devtools-mcp/client` beside `Devtools.layer` reports to
it over Effect RPC; the demo does when opened with `?devtools=http://127.0.0.1:4188`. An agent
connects to `http://127.0.0.1:4188/mcp` (MCP over HTTP) and can ask what the app is doing right
now:

| Tool                                     | What it gives                                                                                      |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `list_stores`, `get_state`, `get_log`    | The stores, a store's state, its recorded actions                                                  |
| `travel_to`, `run_action`, `load_log`    | Step one store through its log, carry out an action, replay another log                            |
| `get_ui_state`, `set_ui_state`           | Every piece of UI state by component path; set one (refused when it does not fit its Schema)       |
| `get_timeline`, `rewind`                 | The one log with trace ids; show the whole app as it was after a moment                            |
| `list_components`, `get_component`       | The mounted components; one component's props, UI state, services and recovered failures           |
| `get_trace`                              | The spans the page recorded for a trace                                                            |
| `get_navigation`                         | The newest route change, its trace id and its spans; `back` counts back, `lens` keeps one kind     |
| `step`                                   | One moment earlier or later; gives the moment and every span of its trace                          |
| `fork`, `list_branches`, `switch_branch` | Fork the program at the moment shown, list the branches, make another one the running one          |
| `count_moments`                          | How many times each thing happened, most frequent first                                            |
| `diff_states`                            | What changed in a store between two of its actions, by path                                        |
| `export_session`, `load_session`         | Every store's log and all UI state as one JSON value; replay it here or in another copy of the app |

The same tools answer from a shell: `bun run --filter @spar/devtools-mcp cli tools` lists them and
`bun run --filter @spar/devtools-mcp cli call <tool> '<json>'` asks one (add `--url` when the
server is not on 127.0.0.1:4188).

Each failure comes back as a plain sentence. With several pages linked, the tools speak for the
one that reported last.

### App

`App.mount(component, { target, layer })` never returns; interrupting it unmounts everything. If a
component dies (a `SPAR_` refusal such as `SPAR_REACTIVE_GIVEN_ONCE`, or any defect), the app is cleared
and the cause is logged as an error, `App.mount stopped`, so it never fails silently.
`App.CrashReporter` is the reference to replace to receive crashes.

#### Any renderer, chosen by a layer

Where a component is drawn is a `Renderer` service. `target` is the short way of giving the page's
own renderer, `Renderer.dom(target)`; leave `target` out and give a `Renderer` in `layer` instead.
The component and its view do not change between them, and an update writes the same one node.

| Renderer                                           | Where it draws                                                                        |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `Renderer.dom(target)`                             | The page, into `target`, with overlays above it                                       |
| `Renderer.into(target, overlays)`                  | Any document's element; `spar/renderer/memory`'s `page()` makes one outside a browser |
| `Terminal.layer(print)` (`spar/renderer/terminal`) | A document of its own, printed as text through `print` after each change              |
| `Renderer.html`                                    | Text, for a server: each value read once, with the markers the browser takes over by  |

```ts
const program = Effect.gen(function* () {
  const store = yield* Layer.build(CounterStore.layer.pipe(Layer.provideMerge(State.layer)))
  const counter = yield* Effect.provide(Effect.service(CounterStore), store)

  yield* Effect.forkScoped(
    App.mount(Counter, {
      layer: Layer.merge(
        Layer.succeedContext(store),
        Terminal.layer((frame) => Console.log(`${frame}\n--`)),
      ),
    }),
  )
  yield* Effect.sleep("50 millis")
  yield* counter.commands.incremented({ by: 1 })
  yield* Effect.sleep("50 millis")
  yield* counter.commands.incremented({ by: 2 })
  yield* Effect.sleep("50 millis")
})

await Effect.runPromise(Effect.scoped(program))
```

(`apps/demo/scripts/terminal.ts`)

```tsx
export const rendered = Server.renderToString(Page, {
  layer: Layer.merge(Table.layer, Renderer.html),
})
```

(`apps/ssr/scripts/render-page.tsx`)

(The first draws the demo's counter in a terminal, unchanged; the second renders a page as text with
`Renderer.html`.) The first three draw into a document
and keep it up to date, so `App.mount` takes them; `Renderer.html` writes a page once, so the
`Server` functions take it. Given the other kind, each says which renderer it needs.

### spar/testing

`import * as Testing from "spar/testing"`: `render(view, props)`, `mount(component)`,
`find(role, name?)`, `findText(text)`, `gone(role, name?)`, `eventually(assertion)`,
`click(role, name?)`, `fill(role, name, value)`, `press(key)`. `mount` and `render` set
`View.SlowAfter` to `Infinity`, so a loaded machine adds no `waited` entry to a log a test checks; a
test of that entry provides its own limit.

`Testing.play(component)` mounts a component on a page kept in memory, with no browser and no
global document, and runs it on the test's own clock and scheduler: its stores, tasks and queries
are the real ones, against the layers the test provides, and every wait in them moves with
`TestClock.adjust`. It gives back `click(role, name?)`, `type(role, name, value)`, `press(key)`, `find(role, name?)`
and `has(text)`.
Each step settles first (the page has stopped changing), acts, and settles again, so a test reads
as what a user does and needs no `eventually`. A page that never stops changing fails with
`NotSettled` (`SPAR_PLAY_NOT_SETTLED`), and something missing from the settled page with
`NotOnPage` (`SPAR_PLAY_NOT_ON_PAGE`). `packages/spar/test/play.test.tsx` runs the reset counter's
real task this way, and a query that answers after a second of test time.

`Testing.replay(Store, recording)` turns a recorded session into a regression test. In the
devtools, a store's "Record as a test" button copies its log with the state each step made
(`Store.RecordingText`: the start state, then each action, payload and state). Save it beside a
test and replay it:

```ts
const replayedFrom = (saved: string) =>
  Effect.flatMap(Schema.decodeEffect(Store.RecordingText)(saved), (recording) =>
    Testing.replay(Tally, recording),
  )
```

(`packages/spar/test/replay.test.ts`)

The replay runs each step's reducer from the recorded start, without running tasks: a task's
finish is replayed from the result that was logged. It succeeds with the last state, and fails at
the first step whose state differs with `Diverged` (`SPAR_REPLAY_DIVERGED`), which names the step
and gives the recorded and replayed states. An action the store no longer has fails with
`Store.UnknownAction`, and a state or payload its schemas no longer read with `Unreadable`
(`SPAR_REPLAY_UNREADABLE`).

### @spar/ui

`Button`, `SubmitButton`, `TextField`, `Select`, `RadioGroup`, `Checkbox`, `Switch`, `Tabs`, `Accordion`, `Menu`,
`Dialog(frame, Content.mount(props))` (mounted with `{ onClose }`) and `Toast` (`Toast.Toasts` service, `Toast.Viewport`). Import
`@spar/ui/styles.css` once. One page per component in `apps/stories`. A field's problem, the
text under `TextField`, `Select` and `Checkbox`, has the role `alert`.

- `RadioGroup` (`id`, `label`, `field`, `choices`): native radios for one field of a form, as one
  named group that says the field's problem. The browser gives the arrow keys.
- `Accordion` (`sections`, `several`): sections under headers that open and close, one at a time
  or several. The arrow keys, Home and End move along the headers. Headers are level 3 headings.
- `AlertDialog` (`id`, `title`, `text`, `confirm`, `cancel`, `onConfirm`, `onCancel`): a question that
  has to be answered, shown with a ternary. Focus starts on cancel, Escape cancels, and a
  press outside does nothing.
- `Slider` (`id`, `label`, `min`, `max`, `step`, `field`): a native range for one field of a form, with
  its value shown. The field holds text, as a form's fields do.
- `Menu` (`label`, `text`, `items`): a button that opens a list of things to do. An item is
  `{ label, onChoose, disabled? }`, or one with a `kind`: `check` (`checked`, `onChoose`), `radios` (`choices`,
  `value`, `onChange`), `link` (`href`, `onClick`), `group` (`items`), `menu` (`items`, a menu of its own) and
  `separator`. ArrowDown on the button opens it on the first item and ArrowUp on the last; a press,
  Enter or Space opens it with focus on the menu itself and no item, and then ArrowDown or Home enters
  at the first item, ArrowUp or End at the last, and typing finds one. A `disabled`
  item stays in the arrow keys' order with `aria-disabled` and `data-disabled`, and pressing it does
  nothing. Typing finds an item. A check or a radio leaves the menu open. A menu in a menu opens by its
  arrow key, a press, or the pointer over it. `ContextMenu` and `Menubar` take the same. `text` may be
  `View.live(value)`, so a button that shows the current choice follows it without the menu being made
  again, and an open menu stays open.
- `Popover` (`label`, `text`, `content`): a button that opens a panel beside it. The panel takes
  focus, closes on Escape or a press elsewhere, and gives focus back.
- `Tooltip.make(text)`: gives `trigger`, a part for the button it describes (`use={tip.trigger}`), and `bubble`,
  an element to put next to it. Shown on hover and on focus, put away on leave, blur or Escape.
- `Listbox` (`label`, `name`, `choices`, `value`, `onChange`, `placeholder?`): a select drawn by the kit, for
  when the native control will not do. Arrow keys, Home, End, typing the start of a label, Enter or Space to
  choose, and a hidden input so it posts with a form. Typing on the closed button chooses. `Select` stays the
  native control.
- A choice is `{ value, label, group?, disabled? }`. Groups are shown in the order the first of each comes, and
  those in none together.
- `Combobox` (`label`, `name`, `choices`, `value`, `onChange`): a text box whose typing narrows
  the choices shown below it. Focus stays in the box: the arrow keys mark an option (named by
  `aria-activedescendant`), Enter or a click takes it, Escape closes the list. A button clears it, and a hidden
  input posts the chosen value. `filter(choice, typed)` says what is found; without it a label is found by what
  is in it, accents and case aside, with the letters of `locale`. `empty` is what is said when nothing is.
- `MultiListbox` and `MultiCombobox` are the same with a list for `value`: they stay open while values are
  ticked and unticked, and post an input for each. `MultiCombobox` shows each as a chip with a button to
  remove it; Backspace in the empty box removes the last.
- `Calendar` (`label`, `value`, `onChange`): a month as a grid of days, weeks starting on
  Sunday. Days are `YYYY-MM-DD` strings. One day takes Tab; the arrow keys move a day or a week,
  Home and End go to the ends of the week, Page Up and Page Down change the month, and crossing
  a month's edge turns the page. Enter, Space or a press picks the day. With no value it opens on
  today, read from Effect's `Clock`. `autoFocus` puts focus on that day when it mounts.
  `earliest` and `latest` (optional, `YYYY-MM-DD`) limit what can be picked: the days outside are
  `aria-disabled` and a press on one does nothing, a move or a month change stops at the nearest
  allowed day, and the month buttons are disabled where no allowed day lies that way. The headless
  `Calendar.make` and `RangeCalendar.make` take the same as `bounds: { earliest, latest }`. They also
  take `page`, the shown month (`YYYY-MM`) as a `Held.Given`, so a year view can send the grid to a month
  and an owner hears each page turn (`"press"` from the month buttons, `"key"` from the arrows, `"choose"`
  from a pick in a neighbouring month), or `initialPage` to start on a month and hold it themselves. Both
  give `page` to read. The focused day keeps its day of the month on a new page, or the month's last day.
  `week: { firstDay, locale }` (0 is Sunday; the default is Sunday and `en-US`) sets the day the grid,
  Home and End start a week on and the language of the titles and day names; `weekdays` gives the seven
  days in that order as `{ name, short }` for the column heads. `excluded: (day) => boolean` marks days
  that can't be picked (holidays, closed days): the arrows still reach them, and they read as
  `aria-disabled` like days outside the bounds. `dayLabel: (day) => string` names each day button (the
  default is the long date in the week's locale, `Thursday, November 26, 2026`). Each of `weeks` also
  has `number`, its ISO 8601 week number (the week holding its Monday), for a week-number column, and
  each day beside `text` and `outside` has `date`, its ISO date, for marking weekends, and `isToday`,
  true on the day that was today when the calendar was made.
  `static: true` draws a month that can't be focused or pressed, for showing one read-only.
  `MonthPicker.make` and `YearPicker.make` take the same `label`, `autoFocus`, `value`, `bounds`, `page`
  and `initialPage`: a year's twelve months (`YYYY-MM`, page `YYYY`) or a decade's ten years (`YYYY`, page
  the decade's first year), in rows of three. Each gives `rows` of cells, each with a `cell` (`gridcell`,
  `aria-selected`), a `period` button and its `text`, plus `title`, `grid`, `group`, `heading`, `previous`
  and `next`. The arrows move by one or a row and Home and End to the ends, staying in the grid; a
  period outside `bounds` is `aria-disabled` and a press on it does nothing. They start on the picked
  value's year or decade, or this year's. `Calendar.make` also gives the two levels above its days:
  `months` and `years` are those grids, following the calendar's page, and `climb` is a button that goes
  from month to year to decade (disabled at decade), named by `levelTitle` (`November 2026`, `2026`,
  `2020 – 2029`). `level` says which to draw. A pick in `years` turns the page to that year and comes down
  to `months`; a pick in `months` turns it to that month and comes down to the days. `level` starts it
  at another level, and `minLevel` and `maxLevel` keep it between two: a pick at `minLevel` stays
  there, and `climb` is disabled at `maxLevel`. A pick that ends at `minLevel` asks `value` for its
  first day (`2024-03-01` for a month, `2024-01-01` for a year), as a month or year picker reports, and
  the `months` and `years` grids mark the month and year of `value`.
- `DatePicker` (`label`, `name`, `value`, `onChange`): a button naming the picked day that opens
  a `Calendar` beside it, focused on that day. A pick closes it and gives focus back; so do
  Escape and a press elsewhere. A hidden input posts the day.
- `Toggle` (`label`, `pressed`, `onToggle`): a button that says whether it is pressed.
- `ToggleGroup` (`label`, `several`, `choices`, `value`, `onChange`): toggles as one named group and one
  stop for Tab, with the arrow keys, Home and End inside it. It holds one or none, or any with
  `several`.
- `Progress` (`label`, `value`, `max`): how far something is. With `null` for `value` it says only that
  something is going on.
- `Avatar` (`name`, `src`): a picture named for its person, or their initials when there is none or
  it does not load.
- `Breadcrumb` (`label`, `crumbs`): the way here as links, the last being the page itself. A crumb is
  `{ title, href, onClick }`, which a `router.link` gives.
- `Pagination` (`label`, `page`, `pages`, `onPage`): Previous, Next, the ends, and the pages beside this
  one. A gap stands only for two pages or more.
- `ContextMenu` (`label`, `items`, `content`): a `Menu`'s list where the pointer asked for it, or at the
  content's corner when the keyboard did. Closing it gives focus back to the content.
- `NavigationMenu` (`label`, `entries`): buttons that each open a list of links, one at a time. The
  arrow keys move along the buttons, the down arrow opens, Escape closes and goes back.
- `Toolbar` (`label`, `groups`): tools in groups, as one stop for Tab with the arrow keys inside it. A
  tool's `pressed` is a `Reactive`, or `null` for one that only does something.
- `ScrollArea` (`label`, `maxHeight`, `content`): a named place that scrolls and takes focus, so the
  keyboard can scroll it.
- `NumberField` (`id`, `label`, `min`, `max`, `step`, `field`): a number for one field of a form, with
  buttons, the arrow keys, Page Up and Page Down (ten steps), Home and End. The field holds text, as a
  form's fields do, so what is being typed is never changed.
- `VirtualList({ item, key, row })` makes a list for one kind of item, mounted with `label`, `items`,
  `height` and `rowHeight`: only the rows near what is seen are drawn, each saying its place in the
  whole. `row` is given its `item` as a `Reactive`, so a plain view is given as `View.of(Row)`. Every row
  has the same height.
- `Table` (`label`, `columns`, `rows`, `empty`): rows of text and numbers. A press on a column's heading
  sorts by it up, then down, then as given.
- `FileDrop` (`id`, `label`, `hint`, `accept`, `several`, `onFiles`): files dropped or chosen. What `accept`
  does not allow is named and not given, dropped files too, which a browser lets through.
- `DateRangePicker` (`label`, `name`, `value`, `onChange`): a first and a last day, `{ start, end }`, picked
  in either order from one month at a time. Two hidden inputs post them.
- `Field` (`id`, `label`, `hint`, `problem`, `children`): a label, a hint and a problem around one control
  with that `id`. `Input` (`id`, `name`, `type`, `value`, `placeholder`, `disabled`, `invalid`) is a text input
  over UI state that points at them. `TextField` is the two together for a field of a form.
- `Fieldset` (`legend`, `disabled`, `children`): a native group that disables all in it at once.
- `FormRoot` (`label`, `busy`, `onSubmit`, `children`): a form that puts focus on the first control with
  a problem after a submit, once the server has answered too. `busy` is the form's `submitting`.
- `CheckboxGroup` (`id`, `label`, `all`, `choices`, `value`, `onChange`): checkboxes as one group, and with
  `all` one that ticks them all, shows when only some are, and brings back what was ticked before.
- `OTPField` (`id`, `label`, `name`, `length`, `kind`, `value`, `onComplete`): a one-time code drawn in slots
  over one text input, so pasting, autofill and screen readers work as in any input.
- `DateField` (`id`, `label`, `name`, `locale`, `value`, `onChange`): a date typed in its locale's order, or
  as `YYYY-MM-DD`, kept when it is left or Enter is pressed.
- `Autocomplete` (`label`, `name`, `suggestions`, `value`, and `Combobox`'s `filter`, `locale` and `empty`): a text input that suggests, and keeps whatever
  was typed.
- `Collapsible` (`id`, `label`, `startsOpen`, `content`): a button that shows and hides what is under it.
- `Menubar` (`label`, `menus`): a row of menus as one stop for Tab. The arrow keys move along it, and
  across from one open menu to the next.
- `Drawer({ id, title, side }, content)` is a dialog from an edge, mounted with `{ onClose }`. Its heading
  is pulled towards that edge to close it.
- `PreviewCard` (`text`, `href`, `content`, `openAfter`, `closeAfter`, `onClick`): a link that shows what it
  leads to while it is hovered or focused. Nothing in the card is only there.
- `RangeCalendar` (`label`, `value`, `autoFocus`, `onChange`): the month a `DateRangePicker` shows. The days
  that would be picked show while the second is looked for.
- `DirectionProvider(direction, content)` draws `content` from right to left or left to right, and turns the
  sideways keys of what is in it around.
- `Meter` (`label`, `value`, `min`, `max`, `text`): a measurement within a range. `Separator` (`isVertical`).

`Events.cancel(event)` is an action that stops what the browser would do with an event, for a
handler that only sometimes takes a key over.

#### Headless

`@spar/ui/headless` has the behaviour without the markup or the look, for `Popover`, `Dialog`,
`AlertDialog`, `Drawer`, `Tooltip`, `PreviewCard`, `Menu`, `ContextMenu`, `Menubar`, `Tabs`, `Accordion`,
`Collapsible`, `ToggleGroup`, `CheckboxGroup`, `Toolbar`, `NavigationMenu`, `Table`, `Listbox`, `Combobox`,
`Autocomplete`, `Command`, `Calendar`, `RangeCalendar`, `DatePicker`, `DateRangePicker`, `MonthPickerInput`,
`YearPickerInput`, `DateField`, `TimeField`, `Avatar`, `Toast`, `Tree`, `FocusTrap`, `Carousel` and
`VirtualList`. `make` is yielded in a component and gives parts for what is always there. `popup` is yielded in a component of yours
wrapped in `View.portal` and gives parts for what exists while it is open. The accessible name of
`Dialog.panel`, of the `popup` of `Popover`, `PreviewCard` and `Menu`, and of `Tabs.make` is a `label`
that is a string or a `Reactive<string>`, so a name from a store follows it. You write the elements:

```tsx
export const HeadlessStory = Effect.fn("HeadlessStory")(
  function* () {
    const popover = yield* Headless.Popover.make({ open: null })

    return { popover, open: popover.open }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Headless</h1>
        <button use={props.popover.trigger} class="own-button">
          Notes
        </button>
        {props.open ? <OwnPanel popover={props.popover} /> : null}
      </section>
    )),
  ),
)
```

(`apps/stories/src/HeadlessStories.tsx`)

- A part has no class and no style, but for where a popup is placed, how far a drawer is pulled, how much of a
  bar is full and how tall a virtual list is. What
  to style by is `data-state` (`open` or `closed`), a drawer's `data-side`, and `data-outside` on a day of another month.
- The components above are these with the kit's classes.
- `make` takes what is held, such as `open`, `selected`, `value` or `sort`: `null`, or a `Held.Given` when the
  app holds it. The components take it as an optional prop. The app may refuse: the component stays as it
  was, and so does the focus. `onAsk` is told why (`Held.Reason`), so refusing `"escape"` or `"outside"` for
  a held `open` is how a popover or dialog stays open on Escape or a press elsewhere.
- The four pickers with a trigger (`DatePicker`, `DateRangePicker`, `MonthPickerInput` holding `YYYY-MM`,
  `YearPickerInput` holding `YYYY`) show their value as `text`: by default the day as "November 26, 2026"
  (`dayText(day, locale)`), a range as two of those joined by " – ", the month as "November 2026" and the year
  as is; a `format` function replaces that, and when empty the text is `placeholder`, or nothing. The trigger
  is named "label: text" unless `namedBy: "label"`, when it carries no name and your `<label for>` names it
  through its `id`. `clear` is a button named `clearLabel` (by default "Clear label"), hidden when empty, that
  asks the empty value and focuses the trigger.
- Picking a span or several, as Mantine's `type="range"` and `type="multiple"`, is its own `make`, beside
  `RangeCalendar` for days: `MonthPicker.makeRange` and `YearPicker.makeRange` hold `{ start, end }` in the
  same strings and pick as `RangeCalendar` does (the first press starts, the span follows the pointer and
  the focus, the second press reports it in order, and every cell in it is `aria-selected`).
  `MonthPickerInput.makeRange` and `YearPickerInput.makeRange` are their inputs, as `DateRangePicker` is
  for days, giving `months` or `years` as the `Held.Given` for the grid, hidden `start` and `end` fields
  named `name-start` and `name-end`, and text such as "March 2026 – May 2026" (`monthsText`).
  `Calendar.makeSeveral` holds a list of days: a press adds or removes one, the list stays in order, and
  each held day is `aria-selected`.
- `DateField.make` reads the typed text with a `format`: `DateField.numeric` (the default, the locale's
  digits) or `DateField.long` ("March 5, 2024", read back from "march 5 2024" too), or your own `show`,
  `parse`, `pattern` and `inputMode`. It asks the day on leaving or Enter, or with `reportAs: "typed"` each
  time the text reads as a day, rewriting the text on leaving. Text that does not read, or a day outside
  `bounds`, sets `problem`, or with `onInvalid: "clear"` goes back to the value's text. `placeholder` replaces
  the pattern. `clear` is a button named `clearLabel` (by default "Clear date"), hidden when empty, that asks
  `""`. With `dropdown: { label, open }` focus opens it and Escape closes it; `popup(field.dropdown)` gives
  the popup's part, and `field.dropdown.day` is the `Held.Given` for your calendar: a picked day writes,
  closes and returns focus to the field.
- `MiniCalendar.make({ value, page?, initialPage?, count?, bounds?, locale?, labels? })` is a strip of `count`
  days (7 by default) from `page`, which starts at the picked day or today. Each day gives `date`, `month`
  (short, in `locale`), `day` and a button `part` named by its ISO date, pressed when it is the value and
  disabled outside `bounds`; a press asks it. `previous` and `next` turn by `count` and are disabled when the
  day beyond is outside `bounds`; they carry no name unless `labels` gives one. There is no grid and no arrow
  keys, as in Mantine.
- The options a `Combobox` or an `Autocomplete` shows change as it is typed in, so each is a component of yours
  that yields `option(list, choice)`, with `choice` as `View.live(choice)`.
- `Listbox.make` and `makeSeveral` with `readOnly: true` keep the trigger focusable with its role and name and
  mark it `aria-readonly`, but a press, ArrowDown and ArrowUp do not open it and typing does not change it.
  It is not disabled, so its field is still sent with the form.
- The fields are functions that give a part for each element, from a form's field: `Field` (`label`, `hint`,
  `problem`), `Controls` (`button`, `submit`, `toggle`, `text`, `select`, `checkbox`), `Input`, `Slider` and
  `NumberField`. `Controls.check({ checked, mixed, disabled, onToggle })` is a checkbox with no form, for a
  plain view: `mixed` is its indeterminate state, and `onToggle` is told what a press would make it. `OTPField` and `FileDrop` have a `make`, and `FormRoot` a `part`.
- `Tabs.make` also takes `activation` (`"automatic"`, the default, selects as the arrows move; `"manual"` only
  moves focus, and a press, Enter or Space selects), `orientation` (`"horizontal"` or `"vertical"`: sets
  `aria-orientation` and keeps to that axis's arrows; with neither, all four move), and `disabled` on a tab
  (`aria-disabled`, a press does nothing, and the arrows still reach it). Focus moves without asking when there
  is nothing to ask (manual, or a disabled tab); otherwise it follows only a selection the app accepted.
- `ScrollArea.make({ label, type?, scrollbars?, scrollbarSize?, scrollHideDelay?, onScrollPositionChange?,
  onReached? })` is a scroll area with bars you draw. `viewport` is the scrolling region (named by `label`),
  measured with `Handle.size` as it or its `content` resizes; `scrollbar(axis)` and `thumb(axis)` are each
  bar's track and thumb, the thumb sized and placed from how much of the content shows, and `corner` fills
  where two bars meet. `type` decides when a bar shows: `"hover"` (the default) while the pointer is on
  `root` and for `scrollHideDelay` after it leaves, `"scroll"` while scrolling and for the delay after,
  `"auto"` whenever the content overflows, `"always"` or `"never"`. Dragging a thumb scrolls the viewport in
  proportion. `onScrollPositionChange` hears each new position and `onReached` each edge arrived at
  (`"top"`, `"bottom"`, `"left"`, `"right"`). `axes`, `position`, `visible(axis)`, `overflowing(axis)` (the
  content is larger than the viewport that way, for hiding a reserved bar's space) and `cornerSize` (the
  corner in pixels, 0 unless two bars show, for stopping each bar short of it) are there to read.
  `stickToEnd: true` keeps the viewport at its vertical end, as a chat transcript does: it starts
  pinned, and while `pinned` the scroll position is the end of the measured size, so new content or a
  shrinking viewport (a phone keyboard opening) keeps the newest line in view. Scrolling or dragging
  toward the start unpins and holds the place while content keeps arriving; reaching the end again pins.
  `pin` pins again, for a jump-to-latest button.
  `ScrollArea.part(label)` stays for a plain focusable region.
- `FocusTrap.make({ active })` gives a `root` part that traps focus in place through
  `Handle.trapFocus`, for content that should hold focus without being an overlay.
- `Carousel.make({ label, count, index, loop?, orientation?, slidesToScroll?, withKeyboardEvents? })`
  is a carousel whose slides move by `slidesToScroll` (default 1). `index` is a `Held.Given<number>`
  or `null`, the first slide in view, kept on a stop (a multiple of the step, up to the last).
  `root` is a region with `aria-roledescription="carousel"`; while `withKeyboardEvents` is not false
  the arrows along `orientation` step it. `container` carries `aria-live="polite"` and its transform:
  `translateX` (or `translateY` when vertical) of `-index` times `var(--slide-size, 100%)`, so with the
  container as wide as the view and the kit setting `--slide-size`, nothing is measured. Each of
  `slides` has a group `part` named `N of M`, hidden from assistive tech while out of view (the
  `slidesToScroll` slides from `index` count as in view). `previous` and `next` are
  buttons with `aria-disabled` `"true"` or `"false"`, and at the ends (unless `loop`, which wraps)
  `data-inactive` and `tabIndex` -1; `canPrevious` and `canNext` are the same as `Reactive<boolean>`s for
  the kit. `indicatorList` is a tablist and
  `indicators` one tab per stop, `Go to slide N`, with one tab stop on the selected one; the arrows on
  an indicator move to the next or previous stop and take focus with them.
- `TimeField.make({ id, label, value, format?, withSeconds?, min?, max?, steps?, labels?, disabled?,
  readOnly? })` is a time
  typed in separate fields. `value` is a `Held.Given<string>`, `HH:mm:ss` in 24 hours (seconds `00`
  unless `withSeconds` shows a seconds field), and `""` while any shown field is empty; it is asked only once every field is set. `format`
  is `"24h"` (the default) or `"12h"`, which adds an AM/PM field. `fields` are spinbuttons in order, each
  with its `kind` (`hours`, `minutes`, `seconds`, `period`), its two-digit `text` (`--` when empty) and a
  `part` named by `labels[kind]` (default `Hours`, `Minutes`, `Seconds`, `AM/PM`). A typed digit fills a
  field and moves focus on once the field is full (`1` then `4` is 14; a `3` in hours is 03 at once); the
  arrows step by `steps[kind]` and wrap; Backspace or Delete empties a field. AM/PM takes A, P and the
  arrows. Leaving a field pulls a value outside `min` or `max` to the nearer bound. `lists` give a listbox
  per field whose options pick that field, for a dropdown that stays one state with the fields, and
  `clear` empties them all; it is named by `labels.clear` (default `Clear time`). `disabled` takes the
  fields out of the tab order; both it and `readOnly` leave keys, picks and `clear` doing nothing.
- `Tree.make({ label, data, expanded, selected, multiple?, expandOnClick?, expandOnSpace?, selectOnClick?,
  allowRangeSelection? })` is the ARIA tree. `data` is nested `{ value, label, children? }` and is read
  once; `expanded` and `selected` are `Held.Given<ReadonlyArray<string>>` or `null` to keep them inside.
  `root` is the `tree`. `rows` are every node in order, flat, each with `key`, `value`, `text`, `level`,
  `parent`, `hasChildren`, `shown` (every ancestor is open), `expanded`, `selected` and three parts:
  `item` (the `treeitem`, one tab stop, `aria-level`, `aria-setsize`, `aria-posinset`, `aria-expanded` on
  branches, `aria-selected`), `label` (the press: opens or closes a branch unless `expandOnClick` is
  false, selects with `selectOnClick`, a range with Shift) and `group` (`role="group"`, hidden while the
  branch is closed) for a kit that nests. Up and Down move along the shown nodes (with Shift, select the
  range from the last pick), Right opens a branch or moves to its first child, Left closes it or moves to
  its parent, Home and End go to the ends, and Space opens or closes a branch unless `expandOnSpace` is
  false.
- `Toast.Toasts` is the queue of notifications. `show({ message, id?, tone?, data?, position?, priority?,
  autoClose? })` adds one (a second show with an id already there does nothing), `update({ id, ...changes })`
  changes it and restarts its wait, `dismiss(id)` removes it, `clean` removes all and `cleanQueue` only those
  waiting. Each of six places (`top-left` to `bottom-center`) shows up to a limit, highest `priority` first
  and then oldest; the rest wait in `queued` and come in as shown ones leave. A shown toast closes after its
  own `autoClose` or the queue's (`false` keeps it). `data` is any JSON for a look to draw (a title, a
  progress figure, an action's name); it stays JSON because it lives in a store. `Toasts.layerWith({ limit?,
  position?, autoClose? })` sets the defaults (5, `bottom-right`, 6 seconds). `Toast.make` gives `showing`,
  `at(position)`, a `region(position)` part for each place's live region, and a `dismiss(id)` part.
- `Slider.make({ bounds, value, initial?, labels?, orientation?, minRange?, pushOnOverlap?, disabled? })` is a
  slider you draw yourself, with one thumb or two: `value` is a `Held.Given` of the values (one number, or a
  pair) or `null` to hold them itself from `initial`. `thumb(index)` is a `role="slider"` element with its
  `aria-value*`, and its keys: the arrows move a step, Page Up and Page Down ten, Home and End to the ends,
  every value snapped to the step and kept inside the bounds. `track` moves the nearest thumb to a press and
  drags it until the pointer is let go (`data-dragging` on the thumb meanwhile). Two thumbs stay `minRange`
  apart (a step by default): one moving into the gap pushes the other along, or stops short with
  `pushOnOverlap: false`. `fraction(index)` is where a thumb sits from 0 to 1, for your offsets. Changes go
  to the owner through `onAsk` with `"key"` or `"press"`. `bounds` is a `Reactive` of `{ min, max, step }`
  (`Reactive.succeed` for fixed ones), so a slider follows bounds that change: the `aria-value*`,
  `values` and `fraction` move with them, and a held value past new bounds is shown at the edge and asked
  for again only when the user next moves it. `Slider.input` stays for a native range in a form.
- `Command.make({ label, choices, onChoose, filter?, locale?, empty?, limit? })` is a command palette's search,
  to sit inside a dialog: `input` is the combobox, `list` a listbox drawn in place (never floated), and
  `option(command, choice)` each shown action, from a component of yours as with `Combobox`. The arrows step
  the active option and wrap, typing starts over, and Enter or a press calls `onChoose`, which decides whether
  to close. Nothing is written back to the input, and Escape and outside presses are left to the dialog.
  `Autocomplete` floats its list, owns Escape and writes the choice into its input, so it cannot be this.
- `Dialog.popup` sends first focus to its `close` part; give it `initialFocus` (a `Handle` on one of your
  elements) for a dialog with no close button, such as a search window whose input should take it.
- `Dialog.panel({ id, label?, onClose })` is a dialog that is not modal, such as a box in a corner its owner
  opens and closes: it gives `part`, `title` and `close`, named by the title or by `label`, with no backdrop,
  no focus trap, and nothing that closes it but its close button (`"press"`). It holds nothing, so it is not
  yielded.
- `PreviewCard.popup(card, { label })` makes the card a dialog by that name, still without taking focus. With
  `Avatar.make({ name, namedBy: "image" })` the root is a plain part and the image is named by its own `alt`,
  so nothing is an image once the picture fails; by default the root is the image, named for the person.
- `Menu.popup` gives `rows`, each a `leaf`, a `group` of them, a `separator` or a `menu`, whose trigger and popup
  come from `Menu.submenu`.
- `FileDrop.make({ id, accept, several, onFiles, maxSize?, maxFiles?, onReject?, drag?, click?, keyboard?,
  disabled? })` judges each file dropped or chosen: a type `accept` refuses, more bytes than `maxSize`, and
  more files at once than `maxFiles`, which refuses them all. `onFiles` gets what passed and `onReject` each
  refused file with its reasons (`"type"`, `"size"`, `"count"`), so a look can say why. `drag` is `"idle"`,
  `"accept"` or `"reject"` while files are over the zone (also as `data-accept` and `data-reject`), judged on
  type and count only, because a browser shows neither names nor sizes until the drop; an `accept` that names
  extensions lets every type through until then. `drag: false` ignores drops, `click: false` keeps the zone's
  press from opening the picker, `keyboard: false` takes the input out of the tab order, and `disabled` does
  all three.
- `Pagination`, `Progress`, `Meter`, `Breadcrumb`, `ScrollArea` and `Separator` are functions that give a part for
  each element.
- `Pagination.stepsOf(page, pages, { siblings?, boundaries?, start? })` lists the pages to draw: `boundaries`
  pages at each end and `siblings` either side of this one (1 and 1 by default), from `start` (1) to `pages`,
  the last page number as Mantine counts it, with a gap only where two or more pages are hidden. `first`,
  `previous`, `next`, `last` and `to(step)` take `{ page, pages, onPage, start?, disabled?, label? }`: the
  first two are disabled on the first page and the last two on the last, `disabled` turns every one off, and
  `label` names a page's button (`Page 3` by default, or `null` to leave it named by its number).
- `Toggle.part({ pressed, onToggle })` and the parts of a `RadioGroup` (`group`, `label`, `labelled`, `input`,
  `problem`) hold nothing, so a plain view builds them from its props.
- `RadioGroup.manual({ id, name, value, choices })` is yielded in a component when an arrow should only move,
  not pick, as a rating's stars do (the browser picks on every arrow, and `input` follows it). `value` is a
  `Held.Given<string>` or `null` to keep it inside. It gives `choices`, each with its `input` part, `value`,
  and `previewed`, the value of the focused choice or `null`: the arrows, Home and End move focus among the
  enabled choices without picking. A press or Space asks the owner with `"choose"`, the checked choice too
  (so an owner can clear on a second press), and Enter asks with `"key"`. Leaving a choice clears the
  preview and `preview(value)` sets it, for hover, so a rating fills its stars up to `previewed` and falls
  back to `value`.


# State, events that interleave, and server data

Three questions come up in every app with async work: where does a piece of state live, what
happens when two things arrive at once, and where does server data go. Spar gives one answer to
each. This page says what the answers are and sets them beside Foldkit's and Treflex's.

### UI state or store state

Ask who would miss it.

- **UI state** is what only the screen would miss: a dropdown is open, which tab is showing, what
  has been typed and not yet sent, where a divider was dragged to. It is made with
  `UiState.make(name, Schema, initial)` in the component's Effect, it belongs to that one
  component, and it is gone when the component unmounts. It never goes in a store. A store that
  knows a dropdown is open is a store that has to be told every time a dropdown opens.
- **Store state** is what the app would miss: the people, the selection that an export will use,
  whether a reset is in progress, what the server last said. It lives in a store, it changes only
  through named commands, and every command is in the log.

A test for the edge cases: if another part of the app, a keyboard shortcut, or an agent would
ever need to read it or change it, it is store state. The selection in the people table is store
state because "Export CSV" reads it. The text in a search box is UI state until something else
needs it.

### What takes time is an Effect

A store is a Schema, pure actions and selectors over its part of the one state. Work that takes
time is a task of the store: an Effect that runs in the store, then changes the state once, when
it finishes. A task says what happens when it is started again, and which commands the store
refuses while it runs.

The counter's reset waits two seconds, then sets the count to 0. While it runs, Add 1 and a second
reset are refused, from a button, a key or an agent alike:

```ts
export class ResetCounterStore extends Store.Tag<ResetCounterStore>()("sidebar/ResetCounter", {
  state: State,
  initialState,
  actions: {
    incremented: Store.action(Schema.Void, (state: State): State => ({
      ...state,
      count: state.count + 1,
    })),
    resetDurationChanged: Store.action(Schema.Finite, (state: State, seconds: number): State => ({
      ...state,
      resetDuration: Math.max(0, seconds),
    })),
  },
  selectors: {
    count: Store.selector(Schema.Finite, (state: State) => state.count),
    resetDuration: Store.selector(Schema.Finite, (state: State) => state.resetDuration),
  },
  tasks: {
    reset: Store.task(Schema.Void, {
      result: Schema.Void,
      run: (_: void, state: State) => Effect.sleep(Duration.seconds(state.resetDuration)),
      finish: (state: State): State => ({ ...state, count: 0 }),
      mode: "switch",
      refuses: ["incremented", "reset"],
    }),
  },
}) {}
```

(`apps/sidebar/src/ResetCounterStore.ts`)

What this rules out:

- **No half-finished reset.** The reset is one task, not a start command and a finish command, so
  nothing can interleave between two steps, and nobody can send the finish early: there is no
  finish command to send.
- **No flag to forget.** `store.running.reset` is true while the task runs. It is worked out from
  the task, not stored in the state, so it cannot disagree with what is running.
- **No check to repeat.** What the reset refuses is written once, on the task. An action does not
  check anything, so a new action cannot forget to.

#### The trap: a phase that nothing ends

The way to write this without a task is a `phase` field: a `resetClicked` command sets it to
`"resetting"`, and an Effect somewhere waits and then sends `resetCompleted` to set it back. It
looks the same in a demo. It is not the same:

- **Nothing owns the end.** The phase is state, but the work that should end it is not. If that
  Effect fails, is interrupted, or was never started (the component that ran it unmounted, a test
  sent only the first command, a reload brought the phase back from storage), the store stays
  `"resetting"` for good, and nothing in it says why.
- **Anyone can end it.** `resetCompleted` is a command like any other, so a button, an agent or a
  stray replay can send it early, halfway through the wait.
- **Every command has to check.** The phase is a lock only if each action looks at it. Add an
  action and forget the check, and it runs in the middle of the reset.
- **A second start starts it again.** `resetClicked` during `"resetting"` starts a second timer
  unless someone wrote a check for that too.

Running work is not state. A task holds the work and the "is it running" together: the phase
cannot outlive the fiber, there is no finish command to send, `refuses` is the one check, and
`mode` says what a second start does. When you find a field that says work is under way, make
the work a task and read `store.running.<task>` instead.

A refused command changes nothing. It shows in the log and the devtools as `refused`, with the
task it met. The task's start and its finish are in the log with what they carried, so a log
replays to the same state. When one run of a task refuses commands three times, Spar also notes
`SPAR_REFUSALS_PILED_UP` against that task (once per run): the screen kept offering something
the store would not do, so disable it while `store.running.<task>` is true.

| `mode`         | What happens when it is started again while it runs              |
| -------------- | ---------------------------------------------------------------- |
| `"switch"`     | The new run replaces the running one, which is interrupted       |
| `"queue"`      | The new run waits for the one before it                          |
| `"concurrent"` | Both run                                                         |
| any mode       | List the task in its own `refuses` and a second start is refused |

Work that must survive a reload and be retried, such as a message to the server, goes through an
`Outbox.channel` instead, which keeps it on the device until it is sent.

### Server data lives in a store

React Query plus props is two systems: a cache that components subscribe to, and the app's own
state, with server data carried between them through props and callbacks. In Spar there is one.
A query is a store, and declaring that a component needs one is a line in that component.

#### The natural way works

A parent reads a value from a store and passes it to a child as a prop. The child declares a
query that uses the prop. That is all anybody writes:

```tsx
export class OrdersQuery extends Query.Tag<OrdersQuery>()("shop/Orders", {
  input: Schema.Int,
  success: Schema.Array(Order),
  failure: ServerUnreachable,
  load: (userId: number) => Effect.flatMap(Effect.service(Server), (found) => found.orders(userId)),
  staleAfter: "30 seconds",
}) {}
```

(`packages/spar/test/serverData.test.tsx`)

```tsx
export const Orders = Effect.fn("Orders")(
  function* ({ userId }: { readonly userId: Reactive.Reactive<number> }) {
    return { orders: yield* OrdersQuery.ask(userId) }
  },
  Effect.map((props) => (
    <p>
      {Reactive.map(props.orders.result, (result) =>
        AsyncResult.match(result, {
          onInitial: () => "Loading orders",
          onFailure: () => "The orders could not be loaded",
          onSuccess: ({ value, waiting }) => `${value.length} orders${waiting ? ", updating" : ""}`,
        }),
      )}
    </p>
  )),
)
```

(`packages/spar/test/serverData.test.tsx`)

```tsx
export const Parent = Effect.fn("Parent")(
  function* () {
    const people = yield* PeopleStore

    return { selected: people.select.selectedId }
  },
  Effect.map((props) => <Orders userId={props.selected} />),
)
```

(`packages/spar/test/serverData.test.tsx`)

That file mounts `Parent` and checks it shows `loaded: 3 orders`.

There is no loader in another file, no fragment, no compile step and no list of dependencies.
What makes that enough:

- **`ask` is a declaration.** It returns at once with a handle: `result`, a reactive Effect
  `AsyncResult` (`Initial`, `Success` or `Failure`, each with a `waiting` flag), and `refetch`.
  It does not wait for data, and no component's Effect
  does, so every query in the tree being mounted is declared in the same
  pass and they all start together. Nesting components does not make a waterfall.
- **The query runs in its store, not in the component.** The store is provided at the root
  (`OrdersQuery.live`), so the request and its result outlive the component that asked, and two
  components that ask for the same input share one request.
- **The input is a value that changes.** `ask` takes a plain value, a reactive value, or a
  reactive `Option`. When it changes, the query for the new input starts; going back to an input
  that is still fresh is a cache hit.
- **A real dependency is an input that is not there yet.** Give `ask` a reactive `Option` made
  from another query's value and it is `waiting` until that value arrives, then starts at once.
  That is the only waterfall there is, and it is visible as a state.

```ts
const askedTogether = Effect.gen(function* () {
  const users = yield* Users.ask()
  const stock = yield* Stock.ask()
  const firstUser = Reactive.map(valueOf(users), (loaded) => Option.fromNullishOr(loaded?.[0]?.id))
  const orders = yield* Orders.ask(firstUser)

  return { users, stock, orders }
})

describe("the natural way: a value from one place feeds a query declared in another", () => {
  it.effect(
    "what waits for nothing starts at once, and a dependent query waits only for its input",
    () =>
      Effect.gen(function* () {
        const { built, noted, whats, answer } = yield* opened
        const declared = yield* Effect.provide(askedTogether, built)

        yield* Effect.yieldNow
        expect(yield* whats).toEqual(["users", "stock"])
        expect(yield* readings(declared.orders)).toEqual(["waiting", null, null, false])

        yield* answer("stock", 40)
        expect(yield* valueOf(declared.stock).get).toBe(40)
        expect(yield* whats).toEqual(["users", "stock"])
        expect(yield* statusOf(declared.orders).get).toBe("waiting")

        yield* answer("users", [ada, grace])
        yield* Effect.yieldNow
        expect(yield* whats).toEqual(["users", "stock", "orders 1"])
        expect(yield* readings(declared.orders)).toEqual(["loading", null, null, true])

        yield* answer("orders 1", ["tea", "ink"])
        expect(yield* readings(declared.orders)).toEqual(["loaded", ["tea", "ink"], null, false])
        expect(
          (yield* Ref.get(noted))
            .filter((seen) => seen.kind === "command")
            .map((seen) => seen.name),
        ).toEqual([
          "test/Users/requested",
          "test/Stock/requested",
          "test/Stock/loaded",
          "test/Users/loaded",
          "test/Orders/requested",
          "test/Orders/loaded",
        ])
      }),
  )

  it.effect("a patch changes what a query holds at once, before the server is asked", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const stock = yield* Effect.provide(Stock.ask(), built)
      const restocked = Effect.provide(
        Stock.patch(undefined, () => 9),
        built,
      )

      yield* Effect.yieldNow
      yield* restocked
      yield* Effect.yieldNow
      expect(yield* readings(stock)).toEqual(["loading", null, null, true])

      yield* answer("stock", 3)
      yield* restocked
      yield* Effect.yieldNow
      expect(yield* readings(stock)).toEqual(["loaded", 9, null, false])
      expect(yield* whats).toEqual(["stock"])
    }),
  )

  it.effect(
    "while another input loads, the last value loaded is still the result, marked waiting",
    () =>
      Effect.gen(function* () {
        const { built, answer } = yield* opened
        const page = yield* SubscriptionRef.make(1)
        const orders = yield* Effect.provide(Orders.ask(Reactive.fromRef(page)), built)

        yield* Effect.yieldNow
        expect(yield* readings(orders)).toEqual(["loading", null, null, true])
        yield* answer("orders 1", ["tea"])
        yield* SubscriptionRef.set(page, 2)
        yield* Effect.yieldNow
        yield* Effect.yieldNow
        expect(yield* readings(orders)).toEqual(["loading", ["tea"], null, true])

        yield* answer("orders 2", ["ink"])
        expect(yield* readings(orders)).toEqual(["loaded", ["ink"], null, false])
      }),
  )

  it.effect("a new input is a new entry in the cache, and going back to one is a cache hit", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const selected = yield* SubscriptionRef.make(1)
      const orders = yield* Effect.provide(Orders.ask(Reactive.fromRef(selected)), built)

      yield* Effect.yieldNow
      yield* answer("orders 1", ["tea"])
      yield* SubscriptionRef.set(selected, 2)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["orders 1", "orders 2"])
      expect(yield* readings(orders)).toEqual(["loading", ["tea"], null, true])

      yield* answer("orders 2", ["ink"])
      expect(yield* valueOf(orders).get).toEqual(["ink"])

      yield* SubscriptionRef.set(selected, 1)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["orders 1", "orders 2"])
      expect(yield* readings(orders)).toEqual(["loaded", ["tea"], null, false])
      expect(yield* Effect.provide(Orders.read(2), built)).toEqual(["ink"])
      expect(yield* Effect.provide(Orders.read(99), built)).toBeNull()
    }),
  )

  it.effect("a plain value is an input too, and two declarations of it share one request", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const first = yield* Effect.provide(Orders.ask(7), built)
      const second = yield* Effect.provide(Orders.ask(7), built)

      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["orders 7"])
      expect(yield* statusOf(first).get).toBe("loading")
      yield* answer("orders 7", ["pen"])
      expect([yield* valueOf(first).get, yield* valueOf(second).get]).toEqual([["pen"], ["pen"]])
    }),
  )

  it.live("a list read a page at a time: the pages so far, whether there is more, and more", () =>
    Effect.gen(function* () {
      const Feed = Effect.fn("Feed")(function* () {
        const feed = yield* Orders.pages({
          first: 1,
          next: (_page, input) => (input < 3 ? Option.some(input + 1) : Option.none()),
        })
        const state = yield* Reactive.zip(feed.loading, feed.failed)

        return {
          items: Reactive.map(feed.pages, (all) => all.flat().join(",")),
          state: Reactive.map(state, ([loading, failed]) => `${loading} ${failed}`),
          more: Reactive.map(feed.more, String),
          onMore: feed.loadMore,
        }
      }, Effect.map(FeedView))
      const found = yield* directory
      const answered = (count: number, exit: (waiting: Asked) => Effect.Effect<boolean>) =>
        Effect.flatMap(
          Effect.repeat(Ref.get(found.asked), {
            until: (all) => all.length === count,
            schedule: Schedule.spaced("5 millis"),
          }),
          (all) => Effect.forEach(all.slice(-1), exit),
        )
      yield* Testing.mount(Feed)
      yield* shows("", "true false", "false")
      yield* Testing.click("button", "More")
      yield* answered(1, (waiting) => Deferred.succeed(waiting.answer, ["a", "b"]))
      yield* shows("a,b", "false false", "true")

      yield* Testing.click("button", "More")
      yield* shows("a,b", "true false", "false")
      yield* answered(2, (waiting) => Deferred.succeed(waiting.answer, ["c"]))
      yield* shows("a,b,c", "false false", "true")

      yield* Testing.click("button", "More")
      yield* answered(3, (waiting) => Deferred.fail(waiting.answer, "down"))
      yield* shows("a,b,c", "false true", "false")
      yield* Testing.click("button", "More")
      expect((yield* Ref.get(found.asked)).map((each) => each.what)).toEqual([
        "orders 1",
        "orders 2",
        "orders 3",
      ])
    }).pipe(
      Effect.provide(
        Orders.live.pipe(
          Layer.provideMerge(Directory.layer),
          Layer.provide(SecureRandom.layerWebCrypto),
        ),
      ),
    ),
  )

  it.live("a list whose next page is one it already has says there is no more", () =>
    Effect.gen(function* () {
      const Feed = Effect.fn("Feed")(function* () {
        const feed = yield* Orders.pages({ first: 1, next: () => Option.some(1) })

        return {
          items: Reactive.map(feed.pages, (all) => all.flat().join(",")),
          state: Reactive.map(feed.loading, String),
          more: Reactive.map(feed.more, String),
          onMore: feed.loadMore,
        }
      }, Effect.map(FeedView))
      const found = yield* directory

      yield* Testing.mount(Feed)
      yield* shows("", "true", "false")

      const asked = yield* Effect.repeat(Ref.get(found.asked), {
        until: (all) => all.length === 1,
        schedule: Schedule.spaced("5 millis"),
      })

      yield* Effect.forEach(asked, (waiting) => Deferred.succeed(waiting.answer, ["a"]))
      yield* shows("a", "false", "false")
      yield* Testing.click("button", "More")
      yield* Effect.sleep("20 millis")
      yield* shows("a", "false", "false")
      expect((yield* Ref.get(found.asked)).map((each) => each.what)).toEqual(["orders 1"])
    }).pipe(
      Effect.provide(
        Orders.live.pipe(
          Layer.provideMerge(Directory.layer),
          Layer.provide(SecureRandom.layerWebCrypto),
        ),
      ),
    ),
  )

  it.live("in components: the parent passes a prop, the child declares its query with it", () =>
    Effect.gen(function* () {
      const OrdersOf = Effect.fn("OrdersOf")(function* ({
        userId,
      }: {
        readonly userId: Reactive.Reactive<number>
      }) {
        const orders = yield* Orders.ask(userId)

        return {
          status: statusOf(orders),
          count: Reactive.map(valueOf(orders), (loaded) => loaded?.length ?? 0),
        }
      }, Effect.map(OrdersView))
      const selected = yield* SubscriptionRef.make(1)
      const Shelf = Effect.fn("Shelf")(function* () {
        return { orders: yield* View.mount(OrdersOf, { userId: Reactive.fromRef(selected) }) }
      }, Effect.map(ShelfView))

      yield* Testing.mount(Shelf)
      yield* Testing.eventually(() =>
        expect(document.querySelector('[aria-label="Orders status"]')?.textContent).toBe("loading"),
      )

      const found = yield* directory
      const asked = yield* Effect.repeat(Ref.get(found.asked), {
        until: (all) => all.length === 1,
        schedule: Schedule.spaced("5 millis"),
      })

      expect(asked.map((each) => each.what)).toEqual(["orders 1"])
      yield* Effect.forEach(asked, (waiting) => Deferred.succeed(waiting.answer, ["tea", "ink"]))
      yield* Testing.eventually(() =>
        expect(document.querySelector('[aria-label="Orders count"]')?.textContent).toBe("2"),
      )
    }).pipe(
      Effect.provide(
        Orders.live.pipe(
          Layer.provideMerge(Directory.layer),
          Layer.provide(SecureRandom.layerWebCrypto),
        ),
      ),
    ),
  )
})

describe("server data in a store", () => {
  it.effect("loads when asked for, once, and is loading, then loaded, as typed states", () =>
    Effect.gen(function* () {
      const { built, noted, users, whats, answer } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)

      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* readings(shown)).toEqual(["loading", null, null, true])
      expect(yield* whats).toEqual(["users"])

      yield* TestClock.adjust("5 seconds")
      yield* answer("users", [ada])

      expect(yield* readings(shown)).toEqual(["loaded", [ada], null, false])
      expect(Object.values(yield* users.select.entries.get)).toEqual([
        {
          status: "loaded",
          value: [ada],
          error: null,
          loadedAt: 5000,
          request: 1,
          input: null,
          traceId: "",
          spanId: "",
          unusedSince: null,
        },
      ])
      expect((yield* Ref.get(noted)).map((seen) => [seen.kind, seen.name])).toEqual([
        ["command", "test/Users/requested"],
        ["data", "test/Users/served"],
        ["command", "test/Users/loaded"],
      ])
    }),
  )

  it.effect("asking again while it loads is not sent twice", () =>
    Effect.gen(function* () {
      const { built, noted, whats } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)

      yield* shown.refetch
      yield* Effect.yieldNow

      expect(yield* whats).toEqual(["users"])
      expect((yield* Ref.get(noted)).map((seen) => seen.name)).toEqual(["test/Users/requested"])
    }),
  )

  it.effect("stays fresh for its stale time, counted from when it loaded", () =>
    Effect.gen(function* () {
      const { built, users, whats, answer } = yield* opened

      yield* TestClock.adjust("5 seconds")
      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      yield* answer("users", [ada])
      yield* TestClock.adjust("1 minute")
      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users"])

      yield* TestClock.adjust("1 second")

      const later = yield* Effect.provide(Users.ask(), built)

      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users"])
      expect(yield* readings(later)).toEqual(["loading", [ada], null, true])
      expect(Object.values(yield* users.select.entries.get).map((held) => held.loadedAt)).toEqual([
        5000,
      ])
      yield* answer("users", [ada, grace])
      expect(yield* valueOf(later).get).toEqual([ada, grace])
    }),
  )

  it.effect("what was invalidated, or failed after it had loaded, is asked for again", () =>
    Effect.gen(function* () {
      const { built, users, whats, answer, refuse } = yield* opened

      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      yield* answer("users", [ada])
      yield* users.commands.invalidated()
      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users"])

      yield* refuse("users", "gone")
      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users", "users"])
    }),
  )

  it.effect(
    "everything a query does is marked as data in the trace, with where its input came from",
    () =>
      Effect.gen(function* () {
        const { built, answer } = yield* opened
        const spans = yield* Layer.build(Spans.layer())
        const buffer = Context.get(spans, Spans.SpanBuffer)

        yield* Effect.provide(Effect.provide(Users.ask(), built), spans)
        yield* Effect.yieldNow
        yield* answer("users", [ada])

        const recorded = buffer.recent().filter((span) => span.name.startsWith("test/Users/"))

        expect(recorded.map((span) => [span.name, span.attributes["spar.kind"]])).toEqual([
          ["test/Users/requested", "data"],
          ["test/Users/loaded", "data"],
        ])
        expect(recorded[0]?.attributes["spar.query.after"]).toBe("")
      }),
  )

  it.effect(
    "data already there is served with a short span that points at the trace that loaded it",
    () =>
      Effect.gen(function* () {
        const { built, noted, answer } = yield* opened
        const spans = yield* Layer.build(Spans.layer())
        const buffer = Context.get(spans, Spans.SpanBuffer)
        const asking = (during: string) =>
          Effect.provide(Effect.withSpan(Effect.provide(Users.ask(), built), during), spans)

        yield* asking("pointing at the link")
        yield* Effect.yieldNow
        yield* answer("users", [ada])
        yield* asking("the click")

        const named = (name: string) => buffer.recent().filter((span) => span.name === name)
        const [preload] = named("pointing at the link")
        const [click] = named("the click")
        const [served] = named("test/Users/served")

        expect(preload?.traceId).not.toBe(click?.traceId)
        expect(served?.traceId).toBe(click?.traceId)
        expect(served?.attributes).toMatchObject({
          "spar.kind": "data",
          "spar.query.served_from": preload?.traceId,
        })
        expect((yield* Ref.get(noted)).findLast((seen) => seen.kind === "data")?.detail).toEqual({
          key: "null",
          from: preload?.traceId,
        })
      }),
  )

  it.effect(
    "the served span links to the span that loaded the data, and to nothing when no span did",
    () =>
      Effect.gen(function* () {
        const { built, answer } = yield* opened
        const inner = yield* Effect.tracer
        const made = MutableRef.make<ReadonlyArray<Tracer.Span>>([])
        const watching = Tracer.make({
          span: (options) => {
            const span = inner.span(options)

            MutableRef.update(made, (all) => [...all, span])

            return span
          },
        })
        const during = <A, E, R>(name: string, effect: Effect.Effect<A, E, R>) =>
          Effect.withTracer(Effect.withSpan(Effect.provide(effect, built), name), watching)
        const linksOf = (name: string) =>
          MutableRef.get(made)
            .findLast((span) => span.name === name)
            ?.links.map((link) => [link.span.traceId, link.span.spanId, link.span.sampled])

        yield* during("first", Users.ask())
        yield* Effect.yieldNow
        yield* answer("users", [ada])
        yield* during("second", Users.ask())

        const first = MutableRef.get(made).find((span) => span.name === "first")

        expect(linksOf("test/Users/served")).toEqual([[first?.traceId, first?.spanId, true]])

        yield* Effect.provide(Orders.ask(5), built)
        yield* Effect.yieldNow
        yield* answer("orders 5", ["tea"])
        yield* during("third", Orders.ask(5))
        expect(linksOf("test/Orders/served")).toEqual([])
      }),
  )

  it.effect("data nobody is using is released, and dropped after a while", () =>
    Effect.gen(function* () {
      const { built, noted, answer } = yield* opened
      const orders = yield* Effect.provide(Effect.service(Orders), built)
      const keys = Effect.map(orders.state.get, (now) => Object.keys(now.entries))
      const said = Effect.map(Ref.get(noted), (all) =>
        all.filter((seen) => seen.kind !== "data").map((seen) => seen.name.split("/").at(-1)),
      )

      yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Effect.provide(Orders.ask(1), built)
          yield* Effect.provide(Orders.ask(1), built)
          yield* Effect.yieldNow
          yield* answer("orders 1", ["tea"])
        }),
      )
      yield* Effect.yieldNow
      expect(yield* keys).toEqual(["1"])
      expect(yield* said).toEqual(["requested", "loaded", "released"])

      yield* TestClock.adjust("5 minutes")
      expect(yield* keys).toEqual([])
      expect(yield* said).toEqual(["requested", "loaded", "released", "dropped"])
    }),
  )

  it.effect("the wait before a drop does not hold on to the trace it was released in", () =>
    Effect.gen(function* () {
      const { built, answer } = yield* opened
      const orders = yield* Effect.provide(Effect.service(Orders), built)
      const spans = yield* Layer.build(Spans.layer())
      const buffer = Context.get(spans, Spans.SpanBuffer)

      yield* Effect.provide(
        Effect.withSpan(
          Effect.scoped(
            Effect.gen(function* () {
              yield* Effect.provide(Orders.ask(4), built)
              yield* Effect.yieldNow
              yield* answer("orders 4", ["tea"])
            }),
          ),
          "the page that was left",
        ),
        spans,
      )
      yield* Effect.yieldNow
      yield* TestClock.adjust("5 minutes")

      const named = (name: string) => buffer.recent().filter((span) => span.name === name)
      const [page] = named("the page that was left")
      const [released] = named("test/Orders/released")

      expect(released?.traceId).toBe(page?.traceId)
      expect(named("test/Orders/dropped")).toEqual([])
      expect(Object.keys((yield* orders.state.get).entries)).toEqual([])
    }),
  )

  it.effect("data that is asked for again before it is dropped is kept", () =>
    Effect.gen(function* () {
      const { built, noted, answer } = yield* opened
      const orders = yield* Effect.provide(Effect.service(Orders), built)
      const selected = yield* SubscriptionRef.make(1)

      yield* Effect.scoped(Effect.provide(Orders.ask(1), built))
      yield* Effect.yieldNow
      yield* answer("orders 1", ["tea"])
      yield* TestClock.adjust("1 minute")
      yield* Effect.provide(Orders.ask(Reactive.fromRef(selected)), built)
      yield* TestClock.adjust("5 minutes")
      expect(Object.keys((yield* orders.state.get).entries)).toEqual(["1"])
      expect(
        (yield* Ref.get(noted)).filter((seen) => seen.name === "test/Orders/held").length,
      ).toBe(1)

      yield* SubscriptionRef.set(selected, 2)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(
        Object.values((yield* orders.state.get).entries).map((entry) => entry.unusedSince === null),
      ).toEqual([false, true])
    }),
  )

  it.effect("over its size, a cache drops what has been unused the longest at once", () =>
    Effect.gen(function* () {
      const { built, answer } = yield* opened
      const few = yield* Effect.provide(Effect.service(Few), built)
      const once = (id: number) =>
        Effect.andThen(
          Effect.scoped(
            Effect.andThen(
              Effect.andThen(Effect.provide(Few.ask(id), built), Effect.yieldNow),
              answer(`orders ${id}`, ["x"]),
            ),
          ),
          Effect.andThen(TestClock.adjust("1 second"), Effect.yieldNow),
        )

      yield* once(1)
      yield* once(2)
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["2"])
      yield* once(3)
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["3"])

      const early = yield* Scope.make()

      yield* Effect.provideService(Effect.provide(Few.ask(7), built), Scope.Scope, early)
      yield* Effect.yieldNow
      yield* answer("orders 7", ["x"])
      yield* once(8)
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["7"])
      yield* once(6)
      yield* TestClock.adjust("1 second")
      yield* Scope.close(early, Exit.void)
      yield* Effect.yieldNow
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["7"])

      yield* Effect.provide(Few.ask(9), built)
      yield* Effect.yieldNow
      yield* answer("orders 9", ["x"])
      yield* once(4)
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["9"])
    }),
  )

  it.effect("an input that is set again to what it already was is not looked at again", () =>
    Effect.gen(function* () {
      const { built, noted, answer } = yield* opened
      const selected = yield* SubscriptionRef.make(1)
      const served = Effect.map(
        Ref.get(noted),
        (all) => all.filter((seen) => seen.name === "test/Orders/served").length,
      )

      yield* Effect.provide(Orders.ask(Reactive.fromRef(selected)), built)
      yield* Effect.yieldNow
      yield* answer("orders 1", ["tea"])
      yield* SubscriptionRef.set(selected, 1)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(yield* served).toBe(0)
    }),
  )

  it.effect("what is asked for again by hand or by invalidation forgets which span loaded it", () =>
    Effect.gen(function* () {
      const { built, users, answer } = yield* opened
      const loadedBy = Effect.map(users.state.get, (now) =>
        Object.values(now.entries).map((entry) => [entry.traceId === "", entry.spanId === ""]),
      )
      const spans = yield* Layer.build(Spans.layer())
      const handle = yield* Effect.provide(
        Effect.withSpan(Effect.provide(Users.ask(), built), "the first ask"),
        spans,
      )

      yield* Effect.yieldNow
      yield* answer("users", [ada])
      expect(yield* loadedBy).toEqual([[false, false]])

      yield* handle.refetch
      yield* Effect.yieldNow
      expect(yield* loadedBy).toEqual([[true, true]])
      yield* answer("users", [ada])

      yield* Effect.provide(
        Effect.withSpan(Effect.provide(Users.ask(), built), "asked again"),
        spans,
      )
      yield* Effect.provide(Users.invalidate, built)
      yield* Effect.yieldNow
      expect(yield* loadedBy).toEqual([[true, true]])
    }),
  )

  it.live(
    "coming back to the tab or back online asks again for what has gone stale, and only that",
    () =>
      Effect.gen(function* () {
        const { built, whats, answer } = yield* opened
        const live = yield* Layer.build(Layer.provide(LiveStock.live, Layer.succeedContext(built)))
        const asked = (count: number) =>
          Effect.repeat(whats, {
            until: (all) => all.length === count,
            schedule: Schedule.spaced("5 millis"),
          })

        yield* Effect.provide(LiveStock.ask(), live)
        yield* Effect.provide(Users.ask(), built)
        yield* asked(2)
        yield* answer("stock", 3)
        yield* answer("users", [ada])
        yield* Effect.sleep("10 millis")

        yield* hidden("hidden")
        yield* Effect.sleep("20 millis")
        expect(yield* whats).toEqual(["stock", "users"])

        yield* hidden("visible")
        expect(yield* asked(3)).toEqual(["stock", "users", "stock"])
        yield* answer("stock", 4)
        yield* Effect.sleep("10 millis")

        yield* connection("offline")
        yield* connection("online")
        expect(yield* asked(4)).toEqual(["stock", "users", "stock", "stock"])
      }),
  )

  it.effect("a query given a schedule tries again by itself before it calls it a failure", () =>
    Effect.gen(function* () {
      const { built, whats, refuse, answer } = yield* opened
      const patient = yield* Layer.build(Layer.provide(Patient.live, Layer.succeedContext(built)))
      const shown = yield* Effect.provide(Patient.ask(), patient)

      yield* Effect.yieldNow
      yield* refuse("stock", "busy")
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock", "stock"])
      expect(yield* statusOf(shown).get).toBe("loading")
      yield* answer("stock", 9)
      expect(yield* readings(shown)).toEqual(["loaded", 9, null, false])
    }),
  )

  it.effect("by default an answer stays fresh for 500 ms: asks 100 ms apart share one call", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened

      yield* Effect.provide(Stock.ask(), built)
      yield* Effect.yieldNow
      yield* answer("stock", 3)
      yield* TestClock.adjust("100 millis")
      yield* Effect.provide(Stock.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock"])
      yield* TestClock.adjust("500 millis")
      yield* Effect.provide(Stock.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock", "stock"])
    }),
  )

  it.effect("with a stale time of 0 it is stale as soon as time has passed", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const live = yield* Layer.build(Layer.provide(LiveStock.live, Layer.succeedContext(built)))

      yield* Effect.provide(LiveStock.ask(), live)
      yield* Effect.yieldNow
      yield* answer("stock", 3)
      yield* Effect.provide(LiveStock.ask(), live)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock"])
      yield* TestClock.adjust("1 milli")
      yield* Effect.provide(LiveStock.ask(), live)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock", "stock"])
    }),
  )

  it.effect("a failure is a typed state, and the next need tries again", () =>
    Effect.gen(function* () {
      const { built, whats, refuse, answer } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)

      yield* Effect.yieldNow
      yield* refuse("users", "The directory is down")
      expect(yield* readings(shown)).toEqual(["failed", null, "The directory is down", false])

      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users"])
      expect(yield* readings(shown)).toEqual(["loading", null, "The directory is down", true])
      yield* answer("users", [grace])
      expect(yield* readings(shown)).toEqual(["loaded", [grace], null, false])
    }),
  )

  it.effect("an answer to an earlier request, or to nothing that was asked, is ignored", () =>
    Effect.gen(function* () {
      const { built, users } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)
      const [key] = Object.keys((yield* users.state.get).entries)

      yield* users.commands.loaded({ key: key ?? "", request: 0, value: [grace], at: 1 })
      expect(yield* statusOf(shown).get).toBe("loading")
      yield* users.commands.failed({ key: "nothing asked this", request: 1, error: "late" })
      expect(yield* statusOf(shown).get).toBe("loading")
      expect(Object.keys((yield* users.state.get).entries)).toEqual([key])
    }),
  )

  it.effect("invalidating it loads it again at once", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)

      yield* Effect.yieldNow
      yield* answer("users", [ada])
      yield* Effect.provide(Users.invalidate, built)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users"])
      expect(yield* readings(shown)).toEqual(["loading", [ada], null, true])

      yield* answer("users", [grace])
      expect(yield* valueOf(shown).get).toEqual([grace])
    }),
  )

  it.effect(
    "invalidating it loads again only what is in use, and the rest when it is asked for",
    () =>
      Effect.gen(function* () {
        const { built, whats, answer } = yield* opened

        yield* Effect.scoped(Effect.provide(Users.ask(), built))
        yield* Effect.yieldNow
        yield* answer("users", [ada])
        yield* Effect.provide(Users.invalidate, built)
        yield* Effect.yieldNow
        expect(yield* whats).toEqual(["users"])

        yield* Effect.provide(Users.ask(), built)
        yield* Effect.yieldNow
        expect(yield* whats).toEqual(["users", "users"])
      }),
  )

  it.live("can sit beside the view that shows it, with no layer of its own at the root", () =>
    Effect.gen(function* () {
      const Shown = Stock.beside(
        Effect.fn("Shown")(function* () {
          const stock = yield* Stock.ask()

          return {
            status: statusOf(stock),
            count: Reactive.map(valueOf(stock), (loaded) => loaded ?? 0),
          }
        }, Effect.map(OrdersView)),
      )

      yield* Testing.mount(Shown)

      const found = yield* directory
      const asked = yield* Effect.repeat(Ref.get(found.asked), {
        until: (all) => all.length === 1,
        schedule: Schedule.spaced("5 millis"),
      })

      yield* Effect.forEach(asked, (waiting) => Deferred.succeed(waiting.answer, 12))
      yield* Testing.eventually(() =>
        expect(document.querySelector('[aria-label="Orders count"]')?.textContent).toBe("12"),
      )
    }).pipe(Effect.provide(Directory.layer)),
  )

  it("its result is Effect's AsyncResult: nothing asked, loading, loaded, failed, each while waiting", () => {
    expect(
      [
        resultOf(undefined, null),
        resultOf(heldEntry("loading", null, null), null),
        resultOf(heldEntry("loading", null, null), "kept"),
        resultOf(heldEntry("loaded", "tea", null), null),
        resultOf(heldEntry("failed", null, "busy"), null),
        resultOf(heldEntry("failed", "tea", "busy"), null),
      ].map((result) => [statusIn(result), valueIn(result), errorIn(result)]),
    ).toEqual([
      ["waiting", null, null],
      ["loading", null, null],
      ["loading", "kept", null],
      ["loaded", "tea", null],
      ["failed", null, "busy"],
      ["failed", "tea", "busy"],
    ])

    const loaded = resultOf(heldEntry("loaded", "tea", null), null)
    const neverLoaded = resultOf({ ...heldEntry("loading", null, null), loadedAt: null }, "kept")

    expect([
      AsyncResult.isSuccess(loaded) ? loaded.timestamp : "no success",
      AsyncResult.isSuccess(neverLoaded) ? neverLoaded.timestamp : "no success",
    ]).toEqual([1, 0])
  })
})
```

(`packages/spar/test/query.test.ts`)

Users and stock start together. Orders starts the moment users has answered, whether or not
stock has. The test in that file runs exactly this, controls the order of the answers, and checks
it.

The one line of the natural version that matters: the prop has to be passed as the reactive
value it is (`Props.Reactive`), not read out into a plain number first. A plain number works as
an input, but it cannot change and it does not know where it came from.

#### What a query gives

Each of these is an entry in the log and a span in the trace.

| React Query                                | Spar                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useQuery` in a component                  | `yield* TheQuery.ask(input)` in the component's Effect                                                                                                                                                                                                                                                                                                                                                                          |
| `status`, `data`, `error`                  | The handle's `result`, an `AsyncResult` from `effect/reactivity`: read it with `AsyncResult.match`, `AsyncResult.value` or `result.waiting`                                                                                                                                                                                                                                                                                     |
| Query keys                                 | The input, with a Schema. The cache is keyed by its encoded value                                                                                                                                                                                                                                                                                                                                                               |
| `staleTime`                                | `staleAfter`                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `refetch()`                                | The handle's `refetch`                                                                                                                                                                                                                                                                                                                                                                                                          |
| Deduping identical requests                | One request for each input at a time. A second while loading is not sent                                                                                                                                                                                                                                                                                                                                                        |
| A late answer overwriting a newer one      | Ignored: an answer carries the number of the request it answers                                                                                                                                                                                                                                                                                                                                                                 |
| `invalidateQueries` after a mutation       | `TheQuery.invalidate` after the save, in the service method that saves                                                                                                                                                                                                                                                                                                                                                          |
| Keeps old data while loading               | Yes: while a refetch or a new input loads, `result` is the last `Success` with `waiting: true`, so the last rows stay on screen and `waiting` says they are being replaced                                                                                                                                                                                                                                                      |
| `enabled: !!id` for a dependent query      | Pass a reactive `Option`: the query is `waiting` while it is none                                                                                                                                                                                                                                                                                                                                                               |
| Optimistic update                          | `TheQuery.sending(channel, payload, { input, patch, send })` in a layer gives a function that shows the change at once with `TheQuery.patch`, sends it through the outbox, and loads the query again when the send succeeds or the outbox gives up on it. A patch made while the query reloads is kept when that reload answers, since the answer was read before it; the entry is marked stale, so the next ask loads it again |
| Refetch on focus and reconnect             | Yes, for what has gone stale, while a component is using the query                                                                                                                                                                                                                                                                                                                                                              |
| Keeping the last page while the next loads | Nothing to do: `result` keeps the last page, marked `waiting`                                                                                                                                                                                                                                                                                                                                                                   |
| Pagination and infinite lists              | `TheQuery.pages({ first, next })`: the pages loaded so far, whether there is more, and an action that loads the next                                                                                                                                                                                                                                                                                                            |
| Retries                                    | `retry`, a schedule; `result` stays `waiting` until it gives up                                                                                                                                                                                                                                                                                                                                                                 |
| Dropping unused data                       | An entry no component is using is released, and dropped after `dropAfter` (5 minutes unless set). Over `keepAtMost` entries (100 unless set), the longest unused go at once. Both show in the log                                                                                                                                                                                                                               |
| `refetchInterval`                          | `refetchEvery: "10 seconds"`: one timer for each input while any component uses it, none while the page is hidden. A bare number is a type error, since it would read as milliseconds                                                                                                                                                                                                                                           |
| Debouncing a typed input                   | `debounce: "300 millis"`: the first input is asked at once, a changed one only once it has stayed put that long, and `result` keeps the last answer meanwhile                                                                                                                                                                                                                                                                   |

#### A list read a page at a time

A page is an input, so each page is its own entry in the cache. `pages` keeps the list of pages a
component has opened, as that component's UI state, and asks for each:

```tsx
const feed = Effect.fnUntraced(function* () {
  const loaded = yield* PostsQuery.pages({
    first: { after: null },
    next: (page) => Option.map(Option.fromNullishOr(page.nextCursor), (after) => ({ after })),
  })
  const posts = yield* pipe(
    Reactive.map(loaded.pages, (all) => all.flatMap((page) => page.posts)),
    Reactive.mapBy(
      (post: typeof Post.Type) => post.id,
      PostRow,
      (post) => ({ post }),
    ),
  )

  return { posts, loading: loaded.loading, more: loaded.more, onMore: loaded.loadMore }
})
```

(`packages/spar/test/serverData.test.tsx`)

```tsx
export const Feed = Effect.fn("Feed")(
  function* () {
    return yield* feed()
  },
  Effect.map((props) => (
    <section aria-label="Posts">
      <ul>{props.posts}</ul>
      <button
        type="button"
        hidden={Reactive.map(props.more, (more) => !more)}
        onClick={props.onMore}
      >
        More
      </button>
    </section>
  )),
)
```

(`packages/spar/test/serverData.test.tsx`)

The same file mounts `Feed`, presses More, sees the second page, and checks that More goes away
at the end.

`next` is given a loaded page and its input and says what the following input is, or none at
the end. `loadMore` does nothing while the last page is still loading or when there is no more.
`failed` says a page failed. Going back to the list later finds its pages in the cache, by each
page's `staleAfter`. For numbered pages where only one shows at a time, pass the page number as
the input of an ordinary `ask`: its `result` keeps the page on screen, marked `waiting`, while the
next one loads.

Place it like any store: `TheQuery.live` in the app's layers, or `TheQuery.beside(component)` to
ship it with the view that shows it.

#### Another store's action reads it directly

Because the data is in a store, nothing has to carry it. In the showcase the people table loads,
rows are selected, and "Export CSV" is one Effect with no arguments:

```ts
export const exportCsv = Effect.fn("People.exportCsv")(function* () {
  const people = yield* PeopleStore
  const selected = yield* people.select.selected.get

  if (selected.length === 0) return yield* people.commands.nothingToExport()

  const loaded = yield* UsersQuery.read()

  yield* people.commands.exported(csvOf(loaded ?? [], selected))
})
```

(`apps/sidebar/src/People.ts`)

It takes the selection from the store and the emails from the users query. No prop carries a
user, and the view never sees an email it does not draw. The click and the result are one trace
(`apps/sidebar/src/People.ts`, `apps/sidebar/test/people.test.ts`).

A reducer stays pure, so reading another store happens in an Effect, which then records the
result with a command. That is the general shape for all async work: an Effect does the work, a
command records what came of it.

#### Beside Foldkit

Foldkit's side is read from the installed package (0.170.0): `foldkit/asyncData` and the
experimental `foldkit/experimental/query`, which its "API Cache Query" example is built on. Its
plain "API Cache" example does the same by hand with `AsyncData` fields in the Model.

|                         | Foldkit                                                                                                            | Spar                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Where server data lives | In the one Model, as a Query submodel holding an `AsyncData` value                                                 | In a query store                                                                         |
| Declaring one           | `Query.define({ name, data, error, execute })`, with `args` for a keyed one                                        | `Query.Tag<Self>()(key, { input, success, failure, load, staleAfter })`                  |
| States                  | `AsyncData`: `Idle`, `Loading`, `Refreshing(data)`, `Failure(error)`, `Stale(error, data)`, `Success(data)`        | `status` of `waiting`, `loading`, `loaded`, `failed`, with `value` and `error` beside it |
| Wiring it in            | The parent adds the submodel to its Model, lifts the query's update into its own, and folds the completion Message | Provide the layer, or use `.beside(component)`. Nothing is folded by hand                |
| Asking for data         | `loadIfMissing`, `revalidate`, `revalidateOrLoad` return the next Model and a Command from `update`                | `ask(input)` in the component that needs it; `invalidate` after a save                   |
| A late answer           | A generation number on each fetch                                                                                  | A request number on each answer, ignored when it is not the current one                  |
| Stale time              | Not in the query's config as shipped: revalidation is asked for                                                    | `staleAfter`                                                                             |
| Keyed by arguments      | Yes (`KeyedQuery`)                                                                                                 | Yes: the input                                                                           |
| A dependent query       | The `update` branch that handles the first answer starts the second                                                | The second query's input is made from the first one's value; it waits by itself          |
| Reading it elsewhere    | Any `update` branch has the whole Model, so it reads the query's data directly                                     | An Effect calls `TheQuery.read(input)`                                                   |

Both tell "refreshing with old data" and "failed but still holding old data" apart: Foldkit with
`AsyncData`'s `Refreshing` and `Stale`, Spar with Effect's `AsyncResult` (a `Success` or a
`Failure` with `waiting`, and a `Failure` that keeps its `previousSuccess`). Foldkit's query API
is marked experimental. Where Spar is ahead: nothing is lifted or
folded by hand, a stale time is declared, a dependent query needs no code, and every request and
answer is in the log.


# Getting started

Spar apps are Bun and Effect v4 projects. Every example below is copied from code in this repo when
the docs are built, and that code is type-checked and tested in CI; the file is named under each one.

### Two layers

| Layer       | Import from   | What is in it                                                                                                                                   |
| ----------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Render core | `spar/render` | Components, views, reactive values, events, lists, handles, overlays, `mount`. No opinion about where data lives.                               |
| Spar        | `spar`        | All of that, with `Store`, `UiState`, `Query`, `Form`, `Outbox`, `State`, `Tabs`, `Backend`, `Router`, `App`, `Server` and the devtools on top. |

This page uses `spar`. For the core alone, with a ref, a reducer, atoms or a store of your own, read
[The render core](render-core.md). [When you need a store](when-you-need-a-store.md) says which to
pick.

### Set up a project

In `tsconfig.json`, point JSX at Spar: `"jsx": "react-jsx"` and `"jsxImportSource": "spar"` under
`compilerOptions` (this repo sets them once, in `tsconfig.base.json`).

In `vite.config.ts`, add the build check and the same JSX setting:

```ts
import { sparJsx } from "spar/transform/vite"
import { defaultClientConditions, defineConfig } from "vite"

export default defineConfig({
  plugins: [sparJsx],
  resolve: { conditions: ["@pleat/source", ...defaultClientConditions] },
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  server: { host: "127.0.0.1", port: 4180 },
})
```

(`apps/stories/vite.config.ts`)

For `Bun.build` use `spar/transform/bun`, as `apps/demo/scripts/build.ts` does.

The build writes where each component is (`src/Cart.tsx:12:20`, never an absolute path) beside its
name, in production too, so a crash report can say it. `sparJsxWith({ locations: false })`, from either
module, leaves the locations out.

A server that Bun runs from source has no build, so give it the same step as a preload, in the
`bunfig.toml` beside it. The components it draws then have the names they have in the browser:

<<< apps/ssr/bunfig.toml

### A store

App state lives in stores. A store is a Schema for its state, an initial state, pure actions
with a Schema for each payload, and named selectors with a Schema for what each gives.

```ts
import { Schema } from "effect"
import { Store } from "spar"

const State = Schema.Struct({ count: Schema.Finite })

type State = typeof State.Type

const initialState: State = { count: 0 }

export class CounterStore extends Store.Tag<CounterStore>()("demo/counter/CounterStore", {
  state: State,
  initialState,
  actions: {
    incremented: Store.action(Schema.Struct({ by: Schema.Finite }), (state: State, { by }) => ({
      count: state.count + by,
    })),
    reset: Store.action(Schema.Void, (): State => initialState),
  },
  selectors: {
    count: Store.selector(Schema.Finite, (state: State) => state.count),
    doubled: Store.selector(Schema.Finite, (state: State) => state.count * 2),
  },
}) {}
```

(`apps/demo/src/counter/CounterStore.ts`)

### A component

A component is a function that returns an Effect, made and named with `Effect.fn`. The Effect is a
generator: it yields a store, UI state, a query or any Effect of your own, and returns the props for
the view. The view comes last, in `Effect.map`, and is a plain function of those props. `View.of` lets
it be given values that change and read them as plain values.

```tsx
import { Effect } from "effect"
import { CounterStore } from "./CounterStore.ts"

export const Counter = Effect.fn("Counter")(
  function* () {
    const store = yield* CounterStore

    return {
      count: store.select.count,
      doubled: store.select.doubled,
      onIncrement: store.commands.incremented({ by: 1 }),
      onReset: store.commands.reset(),
    }
  },
  Effect.map((props) => (
    <section aria-label="Counter">
      <h2>Counter</h2>
      <p>
        Count <output aria-label="Count">{props.count}</output>, doubled{" "}
        <output aria-label="Doubled">{props.doubled}</output>
      </p>
      <button onClick={props.onIncrement}>Add one</button>
      <button onClick={props.onReset}>Reset</button>
    </section>
  )),
)
```

(`apps/demo/src/counter/Counter.tsx`)

The Effect and the view run once, when the component mounts. The build follows what each expression
in the markup reads, so a change updates the one text node or attribute it is in; nothing runs again.
`{open ? <Panel /> : <p>Closed</p>}` and `{items.map((item) => <li key={item.id}>{item.name}</li>)}` are
written as in any JSX library. The component is named
`Counter` in the devtools and the trace, as `Effect.fn` says. What the Effect needs and how it
can fail are in the component's type, read from what it yields.

A component that takes props from its parent takes them as its argument, and its parent writes it
in JSX like any element. `Props.of` gives each a Schema, so the inspector can show them all:

```tsx
export const Dropdown = Effect.fn("Dropdown")(
  function* ({ label, items, onPick }: DropdownProps) {
    const open = yield* UiState.make("open", Schema.Boolean, false)

    yield* onKey("Escape", UiState.set(open, false))

    return {
      label,
      items,
      open: UiState.value(open),
      onToggle: UiState.update(open, (now) => !now),
      onPick: (item: string) => [onPick(item), UiState.set(open, false)],
    }
  },
  Effect.map(
    View.of((props) => (
      <div class="dropdown">
        <button aria-expanded={props.open} onClick={props.onToggle}>
          {props.label}
        </button>
        {props.open ? (
          <ul role="menu" aria-label={props.label}>
            {props.items.map((item) => (
              <li key={item} role="menuitem" onClick={() => props.onPick(item)}>
                {item}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    )),
  ),
  Props.of(dropdownProps),
)
```

(`packages/spar/test/components.tsx`)

```tsx
export const Toolbar = Effect.fn("Toolbar")(
  function* () {
    return {
      sort: yield* UiState.make("sort", Schema.String, "Newest"),
      show: yield* UiState.make("show", Schema.String, "Everything"),
    }
  },
  Effect.map((props) => (
    <header>
      <Dropdown
        label="Sort by"
        items={["Newest", "Oldest", "Largest"]}
        onPick={(item) => UiState.set(props.sort, item)}
      />
      <Dropdown
        label="Show"
        items={["Everything", "Mine"]}
        onPick={(item) => UiState.set(props.show, item)}
      />
      <output aria-label="Sort">{props.sort}</output>
      <output aria-label="Shown">{props.show}</output>
    </header>
  )),
)
```

(`packages/spar/test/components.tsx`)

Shared behaviour is a plain Effect that returns props, yielded and spread wherever it is wanted:

```tsx
export const hovering = Effect.map(UiState.make("hovered", Schema.Boolean, false), (hovered) => ({
  hovered: UiState.value(hovered),
  onEnter: UiState.set(hovered, true),
  onLeave: UiState.set(hovered, false),
}))
```

(`packages/spar/test/components.tsx`)

```tsx
export const Avatar = Effect.fn("Avatar")(
  function* ({ name }: { readonly name: string }) {
    return { name, initials: name.slice(0, 1).toUpperCase(), ...(yield* hovering) }
  },
  Effect.map(
    View.of((props) => (
      <figure aria-label={props.name} onPointerenter={props.onEnter} onPointerleave={props.onLeave}>
        <span>{props.initials}</span>
        <figcaption hidden={!props.hovered}>{props.name}</figcaption>
      </figure>
    )),
  ),
)
```

(`packages/spar/test/components.tsx`)

A component with nothing to build is only its view:
`const Title = ({ title }: { readonly title: string }) => <h1>{title}</h1>`. As a tag it takes a title, or
a `Reactive` of one, and follows it.

### Mount it

```tsx
export const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))

  return yield* App.mount(Counter, {
    target,
    layer: CounterStore.layer,
  })
})
```

(`packages/spar/test/gettingStarted.test.tsx`)

Run it with `Effect.runFork(program)`. A store's layer needs nothing from you: `App.mount` provides
the one state its slot lives in. Leave the layer out and it does not compile. `App.mount` only
accepts a component with no errors left and a layer that provides everything it needs. What a child
written in JSX needs is not in its parent's type, because TypeScript gives every JSX expression the
same type, so the Vite plugin checks it when you build: a child needing a service the mount's layer
does not provide stops the build.

### Test it

```tsx
export const theCounterCounts = Effect.gen(function* () {
  yield* Testing.mount(Counter)
  yield* Testing.click("button", "Add one")

  const count = yield* Testing.find("status", "Count")

  yield* Testing.eventually(() => expect(count.textContent).toBe("1"))
}).pipe(Effect.provide(CounterStore.layer))
```

(`packages/spar/test/gettingStarted.test.tsx`)

`it.live("the counter counts", () => theCounterCounts)` runs it with `@effect/vitest`.

### Where to go next

- [Principles](principles.md) for the rules and what each one rules out.
- [The render core](render-core.md) for the part that draws, on its own.
- [API](api.md) for lists, conditionals, UI state, forms, routing, overlays and the outbox.
- `apps/sidebar` for a whole app.


# Recipes

### A timer

Timers are Effect schedules. Turn the stream into a reactive value in the component's Effect; it
stops when the component unmounts.

```ts
const everySecond = Reactive.fromStream(
  0,
  Stream.fromSchedule(Schedule.spaced("1 second")).pipe(Stream.map((count) => count + 1)),
)
```

(`packages/spar/test/events.test.ts`)

### A websocket

Use `effect/socket`. Decode each message with a Schema, then either show it
(`Reactive.fromStream`) or turn it into store commands
(`Effect.forkScoped(Stream.runForEach(messages, store.commands.received))`). Reconnect with
`Stream.retry` and a schedule. Spar adds nothing here.

### Close something on Escape or an outside press

```tsx
const closedOnEscapeOrOutside = Effect.fnUntraced(function* (open: UiState.UiState<boolean>) {
  yield* Events.onDocument("pointerdown", UiState.set(open, false))
  yield* Events.onDocument("keydown", (event) =>
    event.key === "Escape" ? UiState.set(open, false) : [],
  )
})
```

(`apps/demo/src/mail/Thread.tsx`)

and stop presses inside from reaching the document: `<span onPointerdown={Events.stop([])}>`.
For a layer above the page use `View.portal` with `Overlay.dismissable`.

### A dialog with a form

Wrap the form component with the kit's `Dialog` and mount it while some UI state says so. The form
is mounted fresh each time the dialog opens.

```tsx
const dialogs = Effect.fnUntraced(function* (editing: UiState.UiState<Editing>) {
  const onClose = UiState.set(editing, Editing.cases.Nothing.make({}))
  const shared = { editing, onClose }
  const closing = { onClose }
  const when = (tag: Editing["_tag"]) => Reactive.map(editing, Editing.guards[tag])

  return [
    yield* pipe(
      when("Starting"),
      Reactive.when(
        Dialog({ id: "start", title: "Start an agent" }, View.mount(StartForm, shared)),
        closing,
      ),
    ),
    yield* pipe(
      when("AddingProject"),
      Reactive.when(
        Dialog({ id: "project", title: "New project" }, View.mount(ProjectForm, shared)),
        closing,
      ),
    ),
    yield* pipe(
      when("Tagging"),
      Reactive.when(
        Dialog({ id: "tags", title: "Edit tags" }, View.mount(TagsForm, shared)),
        closing,
      ),
    ),
    yield* pipe(
      when("Moving"),
      Reactive.when(
        Dialog({ id: "move", title: "Move to a project" }, View.mount(MoveForm, shared)),
        closing,
      ),
    ),
  ]
})
```

(`apps/sidebar/src/Sidebar.tsx`)

### Work that must reach the server

Queue it on an outbox channel from the service that changes the store. The item is saved on the
device, sent with one idempotency key, and retried until it lands; the store is saved too, so a
reload loses nothing.

```ts
export class AgentStarts extends Context.Service<
  AgentStarts,
  { readonly start: (name: string) => Effect.Effect<void> }
>()("sidebar/AgentStarts") {
  static readonly layer = Layer.effect(
    AgentStarts,
    Effect.gen(function* () {
      const store = yield* BoardStore
      const server = yield* Server
      const queued = yield* Outbox.channel("sidebar/agents/started", Started, ({ name }, key) =>
        server.start(name, key),
      )

      return AgentStarts.of({
        start: Effect.fn("AgentStarts.start")(function* (name: string) {
          yield* store.commands.started({ name })
          yield* queued({ name })
        }),
      })
    }),
  )
}
```

(`apps/sidebar/src/BoardStore.ts`)

Show `outbox.pending` and `outbox.dead` so the person can see what has not been sent.

### Tracing

Every component mount is a span named after its view and every store command is a span named
`<store key>/<action>`. Provide Effect's OTLP layer at the entry point:

```ts
const telemetry = Otlp.layerJson({
  baseUrl: `${location.origin}/otlp`,
  resource: { serviceName: "spar-sidebar" },
  tracerExportInterval: "1 second",
}).pipe(Layer.provide(Backend.layerTelemetry))
```

(`apps/sidebar/src/main.ts`)

Post to your own origin and forward from the server, so the browser needs no cross-origin access to
the collector. `apps/demo/scripts/site.ts` forwards `/otlp` to `OTLP_ENDPOINT` when it is set and
drops traces otherwise.

### Testing a component with fixture layers

Mount the real component and provide test layers for its services.

```ts
const failedLoadIsShown = Effect.gen(function* () {
  const probe = yield* Probe

  yield* mount(LoaderPage)
  yield* Deferred.fail(probe.loaded, new LoadFailed({ message: "The report is missing." }))

  expect((yield* find("alert")).textContent).toBe("The report is missing.")
}).pipe(Effect.provide(layer))

describe("rendering", () => {
  it.live("a component's plain view can be shown on its own with sample props", () =>
    Effect.gen(function* () {
      yield* mount(LoaderStory)

      expect((yield* find("heading", "Sample title")).textContent).toBe("Sample title")
    }),
  )

  it.live("a store change updates the bound text and keeps the surrounding nodes", () =>
    Effect.gen(function* () {
      const board = yield* Board
      const probe = yield* Probe

      yield* mount(BoardPanel)

      const total = yield* find("status", "Total")
      const button = yield* find("button", "Add item")

      yield* board.commands.added({ label: "From a command" })
      yield* Effect.sync(() => button.click())
      yield* findText("From the button")

      expect(total.textContent).toBe("2")
      expect(yield* find("status", "Total")).toBe(total)
      expect(yield* Ref.get(probe.mounts)).toBe(1)
    }).pipe(Effect.provide(layer)),
  )

  it.live("a keyed list keeps each row's node through renames, reorders and removals", () =>
    Effect.gen(function* () {
      const board = yield* Board

      yield* mount(BoardPanel)
      yield* board.commands.added({ label: "Alpha" })
      yield* board.commands.added({ label: "Beta" })

      const alpha = yield* findText("Alpha")
      const beta = yield* findText("Beta")

      yield* board.commands.renamed({ id: "item-1", label: "Alpha, renamed" })
      yield* board.commands.reversed()
      yield* findText("Alpha, renamed")

      expect(yield* labels).toEqual(["Beta", "Alpha, renamed"])
      expect(screen.getAllByRole("listitem")).toEqual([beta, alpha])

      yield* board.commands.removed({ id: "item-2" })
      yield* eventually(() => expect(screen.getAllByRole("listitem")).toEqual([alpha]))
    }).pipe(Effect.provide(layer)),
  )

  it.live("a conditional mounts its component when shown and cancels its scope when hidden", () =>
    Effect.gen(function* () {
      const probe = yield* Probe

      yield* mount(Disclosure)

      const toggle = yield* find("button", "Toggle details")

      expect(screen.queryByRole("note")).toBeNull()

      yield* Effect.sync(() => toggle.click())

      expect((yield* find("note")).textContent).toBe("Now you see me")

      yield* Effect.sync(() => toggle.click())
      yield* gone("note")

      expect(yield* Ref.get(probe.mounts)).toBe(1)
      expect(yield* Ref.get(probe.unmounts)).toBe(1)
    }).pipe(Effect.provide(layer)),
  )

  it.live("a pending component shows its placeholder until the load succeeds", () =>
    Effect.gen(function* () {
      const probe = yield* Probe

      yield* mount(LoaderPage)

      expect((yield* find("status")).textContent).toBe("Loading report")

      yield* Deferred.succeed(probe.loaded, "Quarterly report")

      expect((yield* find("heading", "Quarterly report")).textContent).toBe("Quarterly report")
      expect(screen.queryByRole("status")).toBeNull()
    }).pipe(Effect.provide(layer)),
  )

  it.live("a failed load is shown by the view that recovers its error", () => failedLoadIsShown)
})
```

(`packages/spar/test/render.test.ts`)

### Styling with Pleat

Spar has no opinion about CSS: `class` and `style` take what any CSS tool gives. `@spar/pleat` is a
small optional helper for Pleat. It takes the app's own Pleat, so Spar does not depend on one:
`const { css, styleTag, layer } = make(Pleat)`, where `Pleat` is `import * as Pleat from
"@pleat/core"`. `css(...)` merges styles into a class and skips falsy ones, and `vars(...)` gives
variable bindings as a style:

```tsx
const Card = () => (
  <p class={css(["pad"], false, ["wide"])} style={vars({ name: "--tone", value: "red" })}>
    Card
  </p>
)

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
```

(`packages/pleat/test/pleat.test.tsx`)

`@spar/ui-pleat` is the kit's look in Pleat, for an app's own elements with the kit's headless parts: a style
for each part, by component (`Popover.trigger`, `Popover.popup`), that answers to what the part says, and
the tokens with a light and a dark theme. Give `layer` to `App.mount`, and none of `@spar/ui`'s stylesheet:

```tsx
export const PleatStory = Effect.fn("PleatStory")(
  function* () {
    const popover = yield* Headless.Popover.make({ open: null })

    return { popover, open: popover.open }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Pleat</h1>
        <button use={props.popover.trigger} class={css(Look.Popover.trigger)}>
          Notes
        </button>
        {props.open ? <NotesPanel popover={props.popover} /> : null}
      </section>
    )),
  ),
)
```

(`apps/stories/src/PleatStories.tsx`)

Pleat is a submodule, resolved from source by the condition `@pleat/source` in the bundler and in TypeScript's
`customConditions`.

On a server, `styleTag(rendered)` is the style element with only the rules that page uses; put it
first in the head. For a page sent as a stream, call `styleTag()` for every rule. In the browser,
provide `layer` to `App.mount` to insert themes and global rules before the first view.

### A long action

A handler's actions start in event order and may overlap if they wait on something. Keep handlers
short: a store command, a UI state change, a navigation. Put slow work in a task of the store
(`Store.task`), whose `mode` and `refuses` say what a repeat or another command does while it
runs, or on an outbox channel for what must reach the server. A click or a submit whose handler
is still running ignores a second press of the same element, so a double click on Export or Pay
runs the work once. A handler that finishes at once, such as a store command, counts every click,
and typing is never dropped.


# Aggregates as stores

`@spar/domain` lets an [alchemy domain](https://github.com/alchemy-run/alchemy) aggregate be a
Spar store. It is opt-in: Spar itself has no dependency on alchemy.

An aggregate is a good store. Its commands are named and carry a Schema, `decide` says what each
one records or why it is refused, and `evolve` folds what was recorded into the state. That is
what a store is, with the rules of the domain written once, in the domain.

### The aggregate

```ts
export class Increment extends Domain.Command("Increment", {
  input: { counterId: CounterId },
  events: [Incremented],
  rejects: [ResetInProgress],
}) {}
```

(`packages/domain/test/counter.ts`)

```ts
export class Counter extends Domain.Aggregate("Counter", {
  id: CounterId,
  state: Counting,
  initial: { count: 0, phase: "idle" },
  commands: [Increment, Reset, FinishReset],
  keyOf: (command) => command.counterId,
  decide: {
    Increment: (counter) =>
      counter.phase === "resetting" ? new ResetInProgress() : [new Incremented()],
    Reset: (counter) =>
      counter.phase === "resetting" ? new ResetInProgress() : [new ResetStarted()],
    FinishReset: (counter) =>
      counter.phase === "idle" ? new NoResetInProgress() : [new ResetFinished()],
  },
  evolve: {
    Incremented: (counter) => ({ ...counter, count: counter.count + 1 }),
    ResetStarted: (counter) => ({ ...counter, phase: "resetting" as const }),
    ResetFinished: () => ({ count: 0, phase: "idle" as const }),
  },
}) {}
```

(`packages/domain/test/counter.ts`)

### The store

`Aggregates.store(Aggregate, id)` gives a store over one instance:

- `state` is a reactive value of the aggregate's state. It is a slot in the one state, named
  `Counter/c-1`, so it is in snapshots, in the log and in the devtools like any store.
- `send(command)` sends the command to the aggregate. When the aggregate accepts it, the store
  folds the committed events into its state with the aggregate's own `evolve`, so it does not
  read the instance again. The slot is written under the command's name, with the
  events and the new version as what the write carried. When the aggregate refuses it, the
  Effect fails with the command's typed rejection, and nothing is written.

```ts
const counting = Effect.gen(function* () {
  const counter = yield* Aggregates.store(Counter, "c-1")
  const before = yield* counter.state.get
  const receipt = yield* counter.send(new Increment({ counterId: "c-1" }))
  const after = yield* counter.state.get

  return { before, events: receipt.events.map((event) => event._tag), after }
})

describe("an aggregate as a store", () => {
  it.effect(
    "starts from the aggregate's state, and a command moves the slot in the one state",
    () =>
      Effect.gen(function* () {
        expect(yield* counting).toEqual({
          before: { count: 0, phase: "idle" },
          events: ["Incremented"],
          after: { count: 1, phase: "idle" },
        })

        const snapshot = yield* Effect.flatMap(State.current, (state) => state.snapshot)

        expect(snapshot).toContainEqual({
          path: [],
          name: "Counter/c-1",
          value: { count: 1, phase: "idle" },
        })
      }).pipe(Effect.provide(local), Effect.scoped),
  )

  it.effect(
    "a command the aggregate rejects fails with that typed rejection and changes nothing",
    () =>
      Effect.gen(function* () {
        const counter = yield* Aggregates.store(Counter, "c-2")

        yield* counter.send(new Increment({ counterId: "c-2" }))
        yield* counter.send(new Reset({ counterId: "c-2" }))

        const refused = yield* Effect.flip(counter.send(new Increment({ counterId: "c-2" })))

        expect(refused._tag).toBe("ResetInProgress")
        expect(yield* counter.state.get).toEqual({ count: 1, phase: "resetting" })

        yield* counter.send(new FinishReset({ counterId: "c-2" }))

        expect(yield* counter.state.get).toEqual({ count: 0, phase: "idle" })
      }).pipe(Effect.provide(local), Effect.scoped),
  )

  it.effect(
    "folds committed events with the aggregate's own evolve, skipping events it does not handle",
    () =>
      Effect.gen(function* () {
        const evolve = Counter.definition.evolve
        const state = Counter.definition.state
        const start = { count: 1, phase: "idle" as const }
        const now = yield* Aggregates.folded(evolve, state, start, [
          new Incremented(),
          { _tag: "SomethingElse" },
          new Incremented(),
        ])

        expect(now).toEqual({ count: 3, phase: "idle" })

        const broken = yield* Effect.exit(
          Aggregates.folded({ Incremented: () => ({ count: "many" }) }, state, start, [
            new Incremented(),
          ]),
        )

        expect(broken._tag).toBe("Failure")
      }),
  )

  it("names a write after the command and lists its events by tag, skipping anything untagged", () => {
    expect(Aggregates.tagOf(new Increment({ counterId: "x" }))).toEqual(["Increment"])
    expect([null, 3, {}, { _tag: 4 }].flatMap(Aggregates.tagOf)).toEqual([])
  })
})
```

(`packages/domain/test/store.test.ts`)

A refusal is the domain's rule, not Spar's: Spar has no guards of its own. The test beside this
example sends `Increment` while a reset is running and checks that it fails with
`ResetInProgress` and the state is unchanged.

### In the browser or against a server

Where the aggregate runs is the alchemy layer the app is given, and the store does not change.
For an app with no backend, alchemy's in-memory runtime decides and folds in the page:

```ts
const local = Layer.mergeAll(
  CounterModel.layer(Layer.empty).pipe(Layer.provide(Domain.InMemory)),
  State.layer,
)
```

(`packages/domain/test/store.test.ts`)

### Behind an Api

When the aggregate runs on a server, the page reaches it through the model's alchemy Api.
`Aggregates.remote` takes the aggregate, one of the model's views over it, and the Api client:

```ts
const counterOver = Effect.gen(function* () {
  const api = yield* CounterApi.Client

  return { aggregate: Counter, view: api.CounterView, commands: api }
})
```

(`packages/domain/test/remote.test.ts`)

Each command goes to the Api by its name with a fresh `commandId`, so the server applies it once
however often it is retried. The Api answers with the stream and version it committed, not the
events, so the store then reads the view at that version and writes the slot with what it says.
A refusal fails `send` with the command's typed rejection, as it does in the browser.

The test gives the client alchemy's in-process protocol, which runs the real Api path in memory.
An app gives it `protocolHttp` or `protocolWebSocket` with the server's address instead:

```ts
const served = Layer.mergeAll(
  CounterApi.layerClientInProcess.pipe(
    Layer.provide(CounterModel.layer(Layer.empty).pipe(Layer.provide(Domain.InMemory))),
  ),
  State.layer,
  SecureRandom.layerWebCrypto,
)
```

(`packages/domain/test/remote.test.ts`)

To see other people's commands as they land, run the store's `follow`, for as long as the page
shows it. It follows the view's live stream (pushed over a WebSocket by `protocolWebSocket`) and
writes the slot under the name `Watched`. The store keeps the newest version it has written, so
a snapshot older than a command it already applied is dropped, and one that says nothing new
writes nothing: each state reaches the log once. The test beside this page forks `follow`, has a
second client send `Increment`, and checks that the first store sees it.

### Commands that must arrive

`send` sends a command at once, and its Effect fails if the server cannot be reached. For a
command that must arrive even if the tab closes or the connection drops, yield the store's
`queued` instead (it needs `Outbox` in the app's layers) and call what it returns. The command
is saved on the device first, then delivered by Spar's outbox, with the outbox's key as alchemy's
`commandId`:

- a dropped connection is retried under the same `commandId`, so the server applies the command
  once however many times it is sent;
- a refusal is final: it is written to the slot as `Refused`, naming the command and the
  rejection, and it is not retried;
- what has not been delivered is counted in `Outbox.pending`, and a command the outbox gives up
  on is in `Outbox.dead`, as for any channel.

The tests beside this page check all three against a fake server that drops, refuses or commits.


# Coming from React

| React                                             | Spar                                                                                                             |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| A component function that runs on every render    | `Effect.fn("Name")(function* (props) { ... }, Effect.map(View.of((props) => <jsx />)))`: both run once, on mount |
| Hooks                                             | `yield*` in the component's generator: any Effect, with its needs and errors in the type                         |
| Custom hooks, higher-order components             | A plain Effect that returns props, yielded and spread where it is wanted                                         |
| `useState`                                        | `yield* UiState.make(name, Schema, initial)` for screen state, a store for app state                             |
| `useEffect` with a dependency array and a cleanup | `yield* Effect.forkScoped(...)`: Effect code in the component's scope; cleanup is the scope closing              |
| `useMemo`, `useCallback`, `memo`                  | Not needed: nothing re-runs                                                                                      |
| `useContext`                                      | `yield* TheStore` or any service, provided at `App.mount`                                                        |
| `useQuery`                                        | `yield* TheQuery.ask(input)`                                                                                     |
| `{cond && <X />}`, `cond ? <X /> : <Y />`         | The same, in a view                                                                                              |
| `{items.map((item) => <Row key={item.id} />)}`    | The same, in a view. `key` is needed, and an Effect component takes `View.live(item)`                            |
| `useRef` and `ref`                                | `yield* Handle.make` and `ref={handle}`                                                                          |
| Error boundaries                                  | `View.recover` for expected errors (typed), `View.crash` for defects                                             |
| Suspense                                          | `View.pending(Placeholder)`                                                                                      |
| Portals                                           | `View.portal`                                                                                                    |
| React Router                                      | `Router.route`, `Router.outlet`, `router.link`                                                                   |
| Redux and middleware                              | `Store.Tag`, with async work as Effects on a service, and `Outbox.channel`                                       |
| Testing Library                                   | `spar/testing` (it uses the same queries by role)                                                                |

### Things that will feel different

- **A view runs once.** The build follows what its JSX reads, so read props in the JSX and not in a
  `const` before it (`SPAR_PROP_READ_ONCE`).
- **Hooks are not in the view.** They are yields in the generator before it, and the view is a
  plain function of what the generator returns.
- **Children are tags, as in React.** `<Dropdown label="Sort by" items={...} onPick={...} />`
  inside a view, each keeping its own UI state with nothing wired. A component that can still
  fail is not a tag until `View.recover` handles the failure, so errors stay in the types.
- **A text input's value is UI state or a form field.** Binding it to a store selector or query
  data does not compile, because whatever changes that value would replace what is being typed.
- **Handlers are values.** `onClick={store.commands.reset()}` is an Effect, not a callback. A
  function is only needed when the handler reads the event.
- **Event names follow the DOM.** `onKeydown`, not `onKeyDown`.


# Coming from Foldkit

Both are built on Effect and both keep app state changes explicit and replayable. The differences:

| Foldkit                                              | Spar                                                                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| One Model for the whole app, described by a Schema   | One state tree: stores for app data and `UiState` for a component's own state are slots in it, each with its Schema |
| Messages and one `update`                            | Store actions with a reducer each; commands are `store.commands.<name>(payload)`                                    |
| Commands returned from `update`                      | An Effect on a service that sends commands, and `Outbox.channel` for what must be sent                              |
| `view(model, h)` re-runs and a virtual DOM is diffed | A view runs once; reactive values update single nodes                                                               |
| `h.div([...], [...])`                                | JSX                                                                                                                 |
| Subscriptions as a function of the Model             | Streams forked in the component's Effect, released on unmount                                                       |
| Submodels and OutMessages                            | Components and props; a child's handlers are Effects the parent passes in                                           |
| Routes from parser combinators                       | `Router.route(path, Schema)` values and `Router.outlet`                                                             |
| `foldkit/story` and `foldkit/scene`                  | Stores tested as services; components tested with `spar/testing` by role                                            |
| Crash view                                           | `View.crash` per part, plus `App.CrashReporter`                                                                     |
| DevTools overlay and MCP server                      | Devtools from the Vite plugin, an MCP server and a CLI (`docs/devtools-compared.md`)                                |
| Server rendering and hydration                       | `Server.render` and `App.hydrate`, the same components chosen by layers                                             |

### Porting a screen

`apps/sidebar` is a port of a real Foldkit screen. What moved where:

- Model fields that were only about the screen (`menu`, `tagging`, `naming`, the filter text) became
  `UiState` or form state inside the component that owns them. They are no longer saved or replayed.
- Model fields that are real data (agents, projects, which sections are collapsed) became a saved
  store (`layerSaved`).
- Each Message that changed data became a store action. Messages that only changed screen state
  became `UiState.set` in a handler.
- The pure functions that turned data into sections moved over unchanged in spirit
  (`src/domain.ts`) and are tested the same way.
- `update` tests became store tests; scene tests became `spar/testing` or browser scenarios.

What you give up: declaring the whole Model in one file. The app's state is still one value, one
tree of slots, and the one log, time travel over stores and screen state together, forking and
server rendering are all there.
What you get: rows that update without re-running a view, local state without ceremony, and errors
and services checked at the mount.


# Spar beside an Elm-architecture framework

Foldkit is moving under the Effect organization and its frontend is being rebuilt as Elm-inspired
primitives inside Effect. This page records, as plainly as possible, what differs between that
architecture and Spar's. Foldkit's side is read from the installed package (0.170.0) and from the
two apps in this repo that are written in it (`apps/bench/src/foldkit` and
`apps/bench/src/nav-foldkit`). The rebuilt version is now public as Effect UI, and has its own
page: "Spar beside Effect UI".

### What Spar does that the Elm architecture does not, by its structure

In the Elm architecture there is one Model, one `update`, and a view that is a function of the
Model. These follow from that shape, not from how well it is built:

- **State and server data beside the component that uses them.** A Spar component asks for its
  data in its own Effect (`TheQuery.ask(input)`), and a store can ship with a view
  (`SomeStore.with(Component)`, `SomeQuery.beside(Component)`). In the Elm architecture a child's data is a field in the
  Model, a Message for its answer and a branch in `update`, wired in by each parent. In the
  five-segment navigation written in Foldkit, the click's branch of `update` lists the five
  lookups, and the branch that handles an answer starts the sixth
  (`apps/bench/src/nav-foldkit/main.ts`).
- **The natural prop-then-query style.** A parent passes a value down, the child makes a query
  from it, and the child's query waits for that value by itself, because a reactive value knows
  where it came from. In the Elm architecture "this depends on that" is code in `update`.
- **The dependency graph as data.** Because the dependency is known, it is recorded
  (`spar.query.after`), drawn in the waterfall and given to agents. In the Elm architecture it
  can be read only from the order Commands were returned in.
- **A view runs once.** Reactive values update single nodes. A view that is a function of the
  Model is run again and compared.
- **Component-local state that is not app state.** `UiState` holds what was typed or which menu
  is open without it being a field of the app's Model. It is still recorded and replayed.

Not structural, but built in Spar and absent from Foldkit 0.170.0's devtools protocol: a trace
viewer with lenses and no collector, forking from a past moment, and a waterfall across the page
and the backend (`docs/devtools-compared.md`).

### What Foldkit does better

- **The one value is declared in one place.** Both hold the whole app's state in one value: Spar's
  stores, components' own state and query caches are slots in one tree, read whole with
  `State.current.snapshot` and rewound together. Foldkit declares that value as one Model with one
  Schema in one file; in Spar each slot declares its own Schema where it is used.
- **Every Message is handled in one place,** one `update` with a match over the Messages. Spar
  does not check that every action has considered every state of a store.
- **Speed on a few list operations, in some runs.** In the run at 2fc0a51 Foldkit was ahead of
  plain Spar at updating every 10th row (16.0 ms against 23.8) and at replacing all rows (67.1
  against 70.0), and earlier runs had it ahead at swapping and removing. In the run at 7ce3181
  Spar was ahead or level on every operation (swapping two rows 24.2 against 24.1), so a few
  milliseconds here are within the noise. Spar uses less memory and ships less JavaScript
  (`docs/benchmarks.md`).
- **Tools for testing a whole screen as data** (`foldkit/story`, `foldkit/scene`). Spar tests
  stores as services and components by role.
- **It is not tied to the DOM.** Effect UI, its successor, has a terminal host on OpenTUI. Spar
  draws to the DOM, to an HTML string and to a small terminal renderer, chosen by a Layer.

### What Spar builds that Effect already ships or is likely to

Spar's internals are Effect services, layers, Schemas, RPC and spans. These parts are Spar's own,
and Effect 4.1.4 already has a module in the same territory, so they are where Spar would sit on
Effect's own pieces if its authoring model were kept:

| Spar's own                                   | In Effect today                                        |
| -------------------------------------------- | ------------------------------------------------------ |
| `Reactive` and the cell under it             | `effect/reactivity`: `Atom`, `AtomRef`, `AtomRegistry` |
| `Query`: status, cache, invalidation         | `AsyncResult`, `AtomRpc`, `Reactivity` (invalidation)  |
| The state sent with a server-drawn page      | `effect/reactivity` `Hydration`                        |
| A store's log of actions, kept on the device | `effect/eventlog`                                      |
| The outbox                                   | Nothing found that matches                             |
| The renderer, the router, the devtools       | Nothing today; the announced frontend primitives       |

Spar uses none of the modules in the right-hand column. Whether its model fits on them has not
been tried.


# Spar beside Effect UI

Effect UI (`@effect/ui`, github.com/Effect-TS/ui) is the Effect organization's new frontend
library, grown from Foldkit. This page is read from its source at commit 6f86af8 (26 Nov 2026),
which is not on npm yet. Both apps on this page are in this repo, type-checked and run:
`apps/bench/src/effect-ui` builds against that commit's snapshot.

### The same app in both

The reset counter: Add 1 counts, and Reset waits two seconds, then sets the count to 0. While the
reset runs, Add 1 and a second Reset do nothing.

Spar. The store holds the count, the reset is a task of the store, and the task names what it
refuses while it runs. The component takes what it needs from the store:

```tsx
export class CounterStore extends Store.Tag<CounterStore>()("beside/ResetCounter", {
  state: Counting,
  initialState: { count: 0 },
  actions: {
    added: Store.action(Schema.Void, (state: Counting): Counting => ({ count: state.count + 1 })),
  },
  selectors: { count: Store.selector(Schema.Int, (state: Counting) => state.count) },
  tasks: {
    reset: Store.task(Schema.Void, {
      result: Schema.Void,
      run: () => Effect.sleep(Duration.seconds(2)),
      finish: (): Counting => ({ count: 0 }),
      mode: "switch",
      refuses: ["added", "reset"],
    }),
  },
}) {}
```

(`packages/spar/test/besideEffectUi.test.tsx`)

```tsx
export const ResetCounter = Effect.fn("ResetCounter")(
  function* () {
    const store = yield* CounterStore

    return {
      count: store.select.count,
      resetting: store.running.reset,
      onAdd: store.commands.added(),
      onReset: store.tasks.reset(),
    }
  },
  Effect.map((props) => (
    <section aria-label="Counter">
      <output aria-label="Count">{props.count}</output>
      <button onClick={props.onAdd}>Add 1</button>
      <button onClick={props.onReset} disabled={props.resetting}>
        Reset after a delay
      </button>
    </section>
  )),
)

describe("the reset counter on the page beside Effect UI", () => {
  it.effect("refuses Add 1 and a second reset while the reset runs, then counts from 0", () =>
    Effect.gen(function* () {
      const counter = yield* CounterStore

      yield* counter.commands.added()
      yield* counter.tasks.reset()
      yield* counter.commands.added()
      yield* counter.tasks.reset()

      expect(yield* counter.select.count.get).toBe(1)

      yield* TestClock.adjust(Duration.seconds(2))

      expect(yield* counter.select.count.get).toBe(0)
    }).pipe(Effect.provide(CounterStore.layer.pipe(Layer.provideMerge(OneState.layer)))),
  )

  it.live("draws the count and adds 1 on a click", () =>
    Effect.gen(function* () {
      yield* Testing.mount(ResetCounter)
      yield* Testing.click("button", "Add 1")

      const count = yield* Testing.find("status", "Count")

      yield* Testing.eventually(() => expect(count.textContent).toBe("1"))
    }).pipe(Effect.provide(CounterStore.layer)),
  )
})
```

(`packages/spar/test/besideEffectUi.test.tsx`)

Effect UI. The component is its own Elm program: a Model with a Schema, a message for each thing
that can happen, and `update` returning the next Model and the Commands to run. The wait is a
Command whose answer is the `CompletedReset` message:

```ts
export const CounterMessage = UiSchema.TaggedEnum({
  ClickedAdd: {},
  ClickedReset: {},
  CompletedReset: {},
})
```

(`apps/bench/src/effect-ui/ResetCounter.ts`)

```ts
export class ResetAfterDelay extends Command.Service<ResetAfterDelay>()("counter/ResetAfterDelay", {
  args: {},
  success: CounterMessage,
  mode: "switch",
}) {
  static readonly layer = this.toLayer(() =>
    Effect.as(Effect.sleep(Duration.seconds(2)), CounterMessage.CompletedReset()),
  )
}
```

(`apps/bench/src/effect-ui/ResetCounter.ts`)

```ts
const CounterWithoutLayer = Html.component({
  name: "ResetCounter",
  model: CounterModel,
  message: CounterMessage,
}).make({
  init: () => ({ count: 0, resetting: false }),
  update: {
    ClickedAdd: ($) => ($.model.resetting ? $.model : $.evolve({ count: (count) => count + 1 })),
    ClickedReset: ($) =>
      $.model.resetting ? $.model : $.evolve({ resetting: true }).run(ResetAfterDelay.make({})),
    CompletedReset: ($) => $.evolve({ count: 0, resetting: false }),
  },
  view: (h, model) =>
    h.section.attr("aria-label", "Counter").children(
      h.output.attr("aria-label", "Count").children(String(model.count)),
      h.button.on("click", CounterMessage.ClickedAdd()).children("Add 1"),
      h.button
        .on("click", CounterMessage.ClickedReset())
        .attr("disabled", h.isRunning(ResetAfterDelay) ? "" : undefined)
        .children("Reset after a delay"),
    ),
})
```

(`apps/bench/src/effect-ui/ResetCounter.ts`)

What the two have to say to make "nothing while it resets" true:

- **Spar** writes it once: `refuses: ["added", "reset"]` on the task. No action checks anything, a
  new action is not refused until it is listed, and a refused command is in the log as
  `refused`. Whether it runs is `store.running.reset`, worked out from the task.
- **Effect UI** writes it in each `update` branch: the Model has a `resetting` field, and
  `ClickedAdd` and `ClickedReset` each check it. A new message has to remember to. The
  completion is a message of the component like any other: a parent cannot send it (a parent
  only passes props), but `CompletedReset` handled while idle still sets the count to 0, and the
  devtools' `dispatch` tool can send it. `h.isRunning(ResetAfterDelay)` says whether the Command
  runs, and it is there in `view` only, not in `update`.

The table app of `docs/benchmarks.md` is also written in both (`apps/bench/src/spar`,
`apps/bench/src/effect-ui/main.ts`); there, Effect UI keeps each row with `h.lazy`, as its own
docs show.

### The log

- **Effect UI's `MessageLog` is off unless provided.** It defaults to a no-op, and the runtime
  builds no entry while it is off (`packages/ui/src/internal/messageLog.ts:11-19`,
  `internal/recorder.ts:117`). It is a development and test hook; production observability goes
  through Effect's tracer, logger and metrics (`MessageLog.ts:5-10`). Spar's log is always on,
  because a store changes only through it.
- **Both order one app's entries in one sequence.** Effect UI numbers every entry of one mounted
  root from one counter, across all its components (`internal/recorder.ts:37-42`,
  `internal/runtime.ts:519-521`), and records what caused each (`causedBy`). Spar has one
  timeline for the app: stores, UI state, routes and calls.
- **Replay.** Effect UI's `Story.fromLog` replays one component's path, purely, giving each
  `update` back the props, query results and shared values it read as recorded, and comparing the
  Commands it returns instead of running them (`testing/Story.ts:492-514`). The devtools' time
  travel paints the whole page from each instance's recorded state. Spar replays a store's
  entries to rebuild its state, rewinds the whole app's state to a moment, and forks from it.

### Where Effect UI is stronger

- **A deeper component kit.** `@spar/ui` has a component for each of the 44 that `@effect/ui-kit`
  exports at 87a704b, and 7 it does not have, but most of theirs do more: parts to style your own way,
  disabled parts, orientation, locales, transitions, and whole features such as submenus, snap points
  and measured rows. [The kit beside Effect UI's kit](beside-effect-ui-kit.md) goes through them.
- **Testing a screen as data.** `Story` sends messages and resolves Commands by hand, and
  `HtmlScene` clicks by role, both with no browser and no clock. Spar tests stores as services
  and components by role in a page.
- **Every message of a component in one place,** `update` keyed by message tag: leave one out
  and it does not compile.
- **The causal chain in the devtools:** each entry links to what sent it and to where each
  Command it issued ended, and why.
- **Breadth for its age:** SSR with hydration, a router, `Component.lazy` for code splitting,
  keep-alive children, debounced and many-at-once queries, and a terminal host on OpenTUI.
- **It is Effect's own,** and is likely to be what an Effect user reaches for first.

### Where Spar is stronger

- **A rule written once cannot be forgotten.** `refuses` on a task, and the build refusing
  mistakes it can see (the `SPAR_` codes, each with its fix). Effect UI's
  guards are code in each `update` branch.
- **A view runs once.** Reactive values update the nodes that show them; Effect UI renders the
  instance again and patches what changed (with `h.lazy` to skip unchanged rows).
- **Traces.** Every command, task, query and call is an Effect span, drawn as a waterfall in the
  devtools with no collector. Effect UI's core has no spans at 6f86af8; its log is the record.
- **The log is the state.** Always on, replayed to rebuild state, rewound and forked, and kept on
  the device for a saved store; an outbox resends what the server has not confirmed.
- **Data where it is used.** A component asks for a query in its own Effect, and a reactive input
  makes a dependent query wait by itself. In Effect UI a component declares its queries by name
  with their args, which is close; a query's result stays beside the Model in both.

### Speed and size

Both are in `docs/benchmarks.md`, measured on the same CI box as the others. In the run at
7ce3181, Spar was ahead of Effect UI at selecting a row (3.1 ms against 3.9), updating every
10th row (18.6 against 29.0) and changing one row among 10,000 until the DOM changed (2.4 against
15.7). Effect UI was ahead at clearing 1,000 rows (10.4 against 14.7), swapping two rows (17.8
against 24.2) and starting up (38.8 against 45.1). Creating, replacing and removing rows, changing
one row among 10,000 to the next frame, and memory were close. The table app ships 56.1 kB
gzipped in Spar and 59.1 kB in Effect UI. That run was slower than usual for every framework on
the box, and several milliseconds move between runs, so read the ratios, not single cells.

What is left in clearing, profiled on the box with `bun run --cwd apps/bench profile`: removing
the rows takes Spar about as long as Effect UI, since the DOM is the same and both take it out in
one call. The rest is that each Spar row owns its listeners and subscriptions and lets them go,
where Effect UI's rows hold no listeners (it listens once, on the root). Startup is spread over
module evaluation and setting up the runtime, layers and store, with no step much bigger than
the others.


# Spar beside Solid 2.0

Solid 2.0 came out on 16 Nov 2026. This page is read from the published package `solid-js` 2.0.3:
its `CHEATSHEET.md`, its `diagnostics.json` and its `skills/reactivity-diagnostics/SKILL.md`. No
Solid 2 app was written for it beyond the benchmark's table (`apps/bench-solid2`), so what
follows is what Solid says it does, not what was seen it do, except where the benchmark is named.

### Data that arrives later

|                                   | Solid 2.0                                                                                           | Spar                                                                                                                                                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Declaring it                      | Any computation that returns a promise: `createMemo(() => fetchUser(id()))`                         | A query class with Schemas, then `yield* TheQuery.ask(input)` in the component                                                                                                                                  |
| Reading it before it is there     | The read is "not ready" and the nearest `<Loading>` shows its fallback                              | Nothing waits: the handle is there at once, and the view shows its `result`                                                                                                                                     |
| One piece that needs another      | A computation reads the other's value, so it runs when that value is ready                          | The second query's input is made from the first one's value; it is `waiting` until then                                                                                                                         |
| While the input changes           | `isPending(() => user())`, `latest(id)`, and `createDeferred` to keep the last value on screen      | `result` keeps the last value, marked `waiting`                                                                                                                                                                 |
| A request that is superseded      | The earlier run is cleaned up, and an AbortController registered in it can cancel the request       | The earlier answer is ignored when it lands, because it is not for the newest request. The request is not cancelled                                                                                             |
| A cache by input, a stale time    | Not in the core: a computation holds the value for its current inputs                               | Yes: entries keyed by the encoded input, `staleAfter`, refetch on focus and reconnect                                                                                                                           |
| A change shown before it is saved | `action` with `createOptimisticStore`; the optimistic value reverts by itself when the work settles | `TheQuery.sending(channel, payload, { input, patch, send })`: the change shows at once, the send survives a reload and is retried, and when it lands or the outbox gives up the query loads what the server has |
| Failure                           | `<Errored>`, or an effect's `error` option                                                          | A `Failure` in the handle's `result`, typed by the query's failure Schema; `retry` takes a schedule                                                                                                             |
| Asking again                      | `refresh(user)`, with `affects(user)` to show it as pending                                         | The handle's `refetch`, or `TheQuery.invalidate` from any Effect                                                                                                                                                |

**The same idea in both.** Data that arrives later is a reactive value. What depends on it is
known from what reads it, so nobody lists dependencies or writes a loader beside the route, and
independent pieces load side by side.

**What Solid does better.**

- There is nothing to declare. An async value is a memo, and the old resource primitive is gone.
- A change in flight is a first-class thing: the screen holds what it showed, `isPending` says a
  change is on the way, and an optimistic value reverts by itself.
- A superseded request can be cancelled, not only ignored.
- It is smaller, quicker to start and quicker at most table work. In this repo's benchmark the
  Solid 2 table ships 23.7 kB of JavaScript (gzip) against Spar's 60.6 kB, starts in 6.5 ms
  against 11.0 ms, changes one row among 10,000 in 0.8 ms against 1.0 ms, and selects, swaps and
  removes rows among 1,000 faster. Spar is ahead of it only at updating every 10th row
  (`docs/benchmarks.md`).
- Its run-time diagnostics go much further: 75 codes in `diagnostics.json` against Spar's 34,
  among them slow scopes, effects that write their own source, and requests thrown away.

**What Spar adds.**

- Typed failure and typed requirements. A query's failure is a Schema and its services are in its
  type; a component cannot be mounted without the layers its queries need.
- A cache with a key and a stale time, in the framework.
- One log. Every request and answer is an entry in the same log as every store command
  and UI state change, so the app can be rewound and forked with its server data.
- Traces without a collector: one navigation is one trace, with lenses and the wait of a
  dependent query drawn.
- One state for everything: stores, components' own state and queries are slots in one tree.
- An outbox that keeps what was sent across a reload and sends it again.

### Finding a waterfall

|                        | Solid 2.0                                                                                                                                  | Spar                                                                                                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| When                   | While the app runs in a dev build, with attribution turned on                                                                              | At compile time for a query with no input chained onto another; at build time for a wait written in a component; while the app runs for the rest                                                                                                                                      |
| What is reported       | `ASYNC_WATERFALL`: a chain of requests where each "provably could not start until the previous one resolved", with the time each link took | `SPAR_NEEDLESS_WAIT` (types): a query that takes no input given another query's value does not compile. `SPAR_WAIT_IN_COMPONENT` (build): a `yield*` of a wait in a component's Effect. `SPAR_COMPONENT_WAITED` (log): a component that held its children back, with the milliseconds |
| On the server          | `SSR_BOUNDARY_WATERFALL`: a `<Loading>` boundary that needed three or more passes                                                          | Nothing reported. The server draws again until nothing is loading, and does not say how many times                                                                                                                                                                                    |
| How sure it is         | Two links are reported as information, "leads, not verdicts"; three or more as a warning                                                   | The build rule is certain but narrow; the run-time note fires on time taken, 16 ms or more                                                                                                                                                                                            |
| A chain that is needed | Reported all the same, with advice to preload or join the requests on the server                                                           | Not reported as a problem. It is visible in the trace: the wait is drawn and the request names what its input came from                                                                                                                                                               |
| Known false finding    | Work a preloader or cache had already started; that layer marks its promises with `attribution.markFlight`                                 | None known for the build rule. The run-time note can fire on a slow machine                                                                                                                                                                                                           |

Where the waterfalls come from differs. In Solid a read of a value that is not ready stops the
scope there, so a second read below it does not start until the first has answered; its advice is
to "read ALL async sources before using any". In Spar `ask` returns at once, so two asks in one
component always start together, and the only way to make a waterfall is to wait in a component's
Effect, which is what the two Spar checks look for.

Spar now reports a chain too (`SPAR_QUERY_CHAIN`): three or more requests that each waited for
the one before, or two where the second had the same input as the first and so did not need its
answer. It is worked out from the spans of a trace, so it shows in the trace panel and comes
back from the agents' navigation tool. It says how long after the one before each request started. What Solid's check still does that
Spar's does not: it warns from the running app without anyone asking for a trace.

What Spar's check does that Solid's does not, as far as the package shows: it stops the build
before the code runs.

### Errors written for agents

Solid 2 ships `diagnostics.json` (code, kind, severity, trigger, repair, guide address), prints a
report as `[CODE] message`, an `in` line with the owners, an `at` line with the file, line and
column, and points an agent at a skill file with a section for each code. Spar now does the same
in its own terms: `docs/diagnostics.md`. A crashed part and a component that held its children back
are reported with the path of owning components and the file, line and column where the view was
made. What Spar's reports still lack next to Solid's: a location for anything finer than a view
(a binding, an effect), and an owner path on a store command, which has no component.

### Routing and preloading

Read from the README of Solid Router's main branch, whose 1.0 line targets Solid 2.

|                                         | Solid Router 1.0                                                                                  | Spar                                                                                                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Where a route's data is                 | A `query` function, read with a memo in the component, and started early by the route's `preload` | `ask` in the component; nothing is declared on the route                                                                                        |
| Preload on intent                       | Opt-in for the router: after the pointer rests on a link for 20 ms, or on focus or touch          | Opt-in for each link: `onIntent` on the anchor                                                                                                  |
| What preloading runs                    | The target route's `preload` functions and lazy components                                        | A rehearsal that mounts the app at the target without drawing it, which reaches every `ask`                                                     |
| How long preloaded data counts as fresh | 5 seconds, so the preload and the route's own read share one fetch                                | Data a preload or the server loaded is used once by the first real read, whatever `staleAfter` is; after that, `staleAfter` (500 ms unless set) |
| Going back                              | A back and forward cache for up to 5 minutes                                                      | The query's cache, by `staleAfter`; scroll position is restored                                                                                 |
| After a mutation                        | `revalidate` by key; single flight returns the refreshed route data in the mutation's response    | `TheQuery.invalidate` or `TheQuery.patch` in the Effect that made the change; the refetch is a second request                                   |

Two things Solid Router does that bear on Spar's list of open cases. Preloaded data is fresh for
a few seconds by itself; Spar uses data loaded ahead once whatever the stale time, and keeps any
answer fresh for 500 ms by default. And a mutation's answer brings the refreshed data with it,
where Spar asks again.


# Spar beside Treflex

Treflex is a runtime for front-end state and the work that runs on it (requests, timers, live
connections, multi-step flows), with Solid-style signals and bindings for React and Solid. This
page sets its model beside Spar's, from Treflex's own README and reference (`actions.md`,
`restart-and-records.md`). Both keep work out of components; they differ in where the work lives
and how two pieces of work on the same thing relate.

| Question                      | Treflex                                                                                                           | Spar                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Where work lives              | On an entity in the state tree (an object with an `$Id`); it runs while no view shows it                          | In a task of the store (`Store.task`): one Effect that changes the state once, when it finishes                |
| How state changes             | An action is a generator that writes the entity's draft directly                                                  | An action's reducer returns the next state; an Effect sends commands as its work goes                          |
| Reaching the outside world    | Yields declared effects; the runtime calls the implementation, or a stub in a test                                | Effect services in the Effect's requirements, provided as layers; a test provides other layers                 |
| Two actions on one entity     | Take turns: an action holds its entity until it finishes, so a second one waits                                   | A task names the commands refused while it runs; everything else applies at once                               |
| A repeat while the first runs | `leading` drops the repeat; `latest` stops the one running                                                        | The task's `mode`: `switch` stops the one running, `queue` waits, `concurrent` runs both; or it refuses itself |
| Is it running?                | `inFlight(action, owner)`                                                                                         | `store.running.<task>`, worked out from the task, not stored                                                   |
| A command that does not fit   | Written as code in the action; Treflex's refusals are for code that breaks its rules (a write outside the action) | Refused while a task that names it runs, and logged as `refused`                                               |
| Surviving a reload            | State, timers and connections save to one JSON string; cut-off work is reported                                   | A saved store (`layerSaved`) comes back from the device; an outbox channel resends what was not confirmed      |
| Removing the owner            | Removing an entity stops its work, timers and connections                                                         | A store beside a component closes with it; its fibers stop with its scope                                      |
| Seeing what happened          | A record stream and an activity log                                                                               | One timeline of commands, UI state and routes, each with its trace; time travel and forks in the devtools      |

### What each makes impossible

- **Treflex:** an entity changing under an action while that action waits (the hold), and work
  stopping because its view went away.
- **Spar:** state that changes outside a reducer, a half-finished task (it changes the state once,
  at its end, and has no finish command anyone could send early), a running flag that disagrees
  with what runs, and an older answer landing over a newer one (queries numbering their requests).

### Where they differ in spirit

Treflex makes the action the unit: it holds its entity, runs step by step, and the runtime can
pause, cancel, record and restore it between steps. Spar makes the state the unit: every change is
one command applied at once, and slow work is a task that changes the state once, when it ends.
Treflex queues a second click behind the first; in Spar the task says what a second click does
(`switch`, `queue` or `concurrent`) and which commands wait for nobody but are refused while it
runs. Both put the rule in one place, so it cannot be forgotten by a new command.


# Diagnostics

Every error and lint finding Spar reports has a code that does not change. A report is
the code and what happened, where it happened when that is known, the fix, and a pointer to its
section here:

```
[SPAR_WAIT_IN_COMPONENT] A component's Effect does not wait. Whatever it waits for holds back every component below it, and their queries start late: a waterfall.
  at src/AgentPage.ts:41:23
  fix: Declare the data with a Query and ask for it (yield* TheQuery.ask(input)); the handle is there at once and the view shows its status.
  see: LLMS.md, section "SPAR_WAIT_IN_COMPONENT"
```

A report from the running app about a component also has an `in` line, the components it is
inside from the root down, and its `at` line is where that component's view was made:

```
[SPAR_PART_CRASHED] A part of the page crashed.
  in ShellView > PeopleView
  at /src/PeopleView.tsx:12:27
  fix: Read the defect that follows. If the part is wrapped in View.crash the rest of the page kept working; fix the cause in the component the report names.
  see: LLMS.md, section "SPAR_PART_CRASHED"
```

The same list is in `packages/spar/diagnostics.json` for tools.

#### SPAR_PROP_READ_ONCE

A prop of a view is read outside its JSX, where it would be read once and never follow a change.

Fix: Read it in the JSX, as {props.count + 1}, or make the value in the component's Effect. Take the props whole, or name them plainly: no defaults, rest or nested patterns.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_EFFECT_IN_A_HOLE

An expression in a view changes something. It runs again whenever what it reads changes.

Fix: Change state in a handler or the component's Effect. To order or filter a list use toSorted, toReversed, toSpliced or filter, which make a new one.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_ROW_WITHOUT_A_KEY

A row of a list has no key, so it could not be told apart from the others when the list changes.

Fix: Give the row's element a key from the item: items.map((item) => <li key={item.id}>{item.name}</li>).

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_ROW_NOT_FOLLOWED

A row of a list is not one element made from the item, so the build cannot follow it.

Fix: Take the item alone (whole, or its fields by name) and return one element: no index, defaults, rest, statements or fragment. Put a choice inside the element, and filter the list before mapping it.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_VIEW_OF_NEEDS_A_FUNCTION

View.of was given something other than a view's name or a function written in place, or Props.view something other than a function written in place, so the build cannot see what it reads.

Fix: Write the view inside it: View.of((props: { readonly count: number }) => <p>{props.count + 1}</p>).

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_SPREAD_AFTER_HANDLER

An element has a spread after a handler, a ref or a use. What is in the spread silently replaces it.

Fix: Give behaviour as parts, which are joined: <button use={menu.trigger} onClick={mine}>. Or write the spread first, where what the element writes itself is what it has.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_TWO_SPREADS

An element has two spreads. The second silently replaces what both have: a handler, a ref, an id.

Fix: Give behaviour as parts, which are joined: <button use={[tip.trigger, menu.trigger]}>. Put plain props in one record.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_JSX_OUTSIDE_VIEW

JSX is in a place the build does not follow: a call, || or ??, or an expression of a function that is not a view.

Fix: In a view, choose with a ternary or && and draw a list with .map and a key. Give a view to Effect.map as View.of(view), and name a function used as a tag like a component.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_JSX_BEFORE_ITS_EFFECT

JSX given to Effect.succeed or Effect.as is made before that Effect runs, so the components in it miss the services it is provided and its place in the tree.

Fix: Make the JSX when the Effect runs: Effect.map(effect, (props) => <jsx />), or Effect.sync(() => <jsx />) when there is nothing to build.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_EFFECT_RUN_IN_VIEW

A view cannot run an Effect.

Fix: Yield the work in the component's Effect, the generator before the view, and return the result as a prop.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_STATE_OUTSIDE_STORE

A Ref, a SubscriptionRef or a variable that is assigned again is state the log cannot see.

Fix: Hold state in a Store (Store.Tag, placed with .layer or beside a view with .with) or in UiState.make, so every change is an action in the one log the devtools read.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_CHILD_NEEDS_A_SERVICE

A component drawn inside another needs a service that nothing above it provides: not the layer given to App.mount, and not a store beside a component it is drawn in. TypeScript cannot see this through JSX, so the build checks it.

Fix: Add the service's layer to the layer given to App.mount (or App.hydrate, or Server.render), or ship the store beside the component that needs it with TheStore.with(Component).

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_WAIT_IN_COMPONENT

A component's Effect does not wait. Whatever it waits for holds back every component below it, and their queries start late: a waterfall.

Fix: Declare the data with a Query and ask for it (yield* TheQuery.ask(input)); the handle is there at once and the view shows its status.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_BACKEND_AROUND_SPAR

fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon, FetchHttpClient.layer, a socket dialled with Socket.makeWebSocket and other client libraries go around Backend, so the call is not a span or an entry in the log.

Fix: Call a backend through Backend: Backend.rpc for an Effect RPC group, the HttpClient that Backend.layer provides for HttpApi and JSON clients, or Backend.layerSocket for a WebSocket.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_COMPONENT_WAITED

A component took a frame or more before its children could mount, so their queries started late.

Fix: Find what its Effect waits for, usually a service call that loads data, and move it to a Query the component asks for.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_QUERY_CHAIN

Requests ran one after another: each could start only when the one before had answered.

Fix: If a later request does not need the earlier answer, make its input from something that is there already (a route param, a prop, a store), so they start together. If it does need it, have the backend answer both in one call, or preload the page.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_PART_CRASHED

A part of the page crashed.

Fix: Read the defect that follows. If the part is wrapped in View.crash the rest of the page kept working; fix the cause in the component the report names.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_DUPLICATE_CALL

The same request was made again while an identical one was still on its way.

Fix: Load it once with a Query and let each component that needs it ask for it (yield* TheQuery.ask(input)): one request runs for each input and everyone shares the answer. Do not fetch in a component and pass the data down, and do not fetch the same thing once in each row.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_QUERY_INVALIDATES_ITSELF

A query was invalidated by its own load, which would load it again without end. That invalidate was refused: nothing was loaded again.

Fix: Take the invalidate out of the load, and out of what the load calls. Invalidate after a save, in the service method that saves. To load again as time passes, give the query refetchEvery.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_TYPING_REPLACED

A field the user typed in was given a different value by something that began before their last keystroke, so what they typed since was replaced.

Fix: A text input's value can only be UI state or a form field (anything else is a type error), so this comes from writing that UI state from something slow. Do not copy a saved or loaded value back into a field that is being edited. Keep what is typed as its own state (a form field or UI state) and keep the server's copy beside it: show the field as saved when the answer matches what was sent, and never write the answer into the draft. If the answer must win, apply it only when the field's text is still what was sent.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_REFUSALS_PILED_UP

A command was refused three times while one task of its store ran. Something kept asking for what the store would not do, usually a button that still looks pressable.

Fix: Show that the work is under way and stop offering the command while it runs: read store.running.<task> to disable or hide what sends it. If the command should work while the task runs, take it out of the task's refuses. If pressing again should start over, give the task mode: "switch" and leave it out of its own refuses.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_DUPLICATE_KEY

A keyed list has rows that share a key.

Fix: Give each row its own key in Reactive.mapBy, for example the row's id and not its index or label.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_UNKNOWN_ACTION

The log holds an action this store does not define.

Fix: Load the log into the version of the store that wrote it, or add the action back.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_COMPONENT_WITHOUT_A_NAME

A component has no name, so its place in the tree, its saved state and its trace would be told apart by nothing.

Fix: Make it with Effect.fn and its name: Effect.fn("Cart")(function* () { ... }, Effect.map(CartView)). A plain view is named by its constant. Where Bun runs the source without a build, such as a server, run it with --preload spar/transform/preload.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_VIEW_NOT_BUILT

A view made with View.of or Props.view was not built by Spar's plugin, so nothing in it would follow a change.

Fix: Build with sparJsx from spar/transform/vite or spar/transform/bun, or run Bun with --preload spar/transform/preload. Write it as View.of or Props.view, under those names.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_REACTIVE_GIVEN_ONCE

A value that changes was given to a component that reads its props once, so it would show the first value for good.

Fix: Make the child a View.of view, or have its props take a Reactive and give it View.live(props.value).

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_HANDLE_READ_AS_VALUE

A view tests UI state or a Reactive as if it were its value. It is a handle, so the test would always hold.

Fix: Type the prop as the value, which may be given reactive, and give it UiState.value(open) from the component's Effect.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

#### SPAR_HANDLE_IN_A_CALL

A view gave UI state or a form's value to a call or on as it is, where its type is of a plain value or is not in the view's file, so it cannot tell whether the value or the handle is meant.

Fix: Give the view the value, UiState.value(open), or write the prop's type as UiState in the view's file.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_PART_GREW

A part that changes was given an attribute it did not start with, so nothing on the element follows it.

Fix: Give the part every attribute it may have from the start, as null when it has none. To use a part only sometimes, choose between two elements with a ternary.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_PARTS_DISAGREE

Two parts used on one element each set the same attribute, to different values.

Fix: Set it on the element itself, which wins over its parts, or use the parts on two elements.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_ATTRIBUTE_NOT_SET

An element was given an attribute, class, style, ref, markup or handler that it cannot be.

Fix: An attribute takes text, a number, true, false or nothing; a class or style record takes those of each name; ref takes a Handle, use takes Parts, markup takes Markup, and a handler an Effect, a UI write, a list of them or a function that gives one. Each but ref and a handler may be a Reactive of it.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_NOT_AN_ACTION

A handler gave something that cannot be run.

Fix: Give an Effect, a UI write (UiState.set, UiState.update), a list of them, or nothing.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_CHILD_NOT_DRAWN

A view was given something to show that cannot be drawn, such as a record, a function, true, an Effect or a Stream.

Fix: Give it text, a number, JSX, a list of these, or a Reactive of them: the record's field, Reactive.fromStream for a Stream, or a component for an Effect.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_ELEMENT_AFTER_TEXT

Something that was shown as text, or as nothing, became an element or a list, which a place for text cannot show.

Fix: Choose with a ternary or && whose arm is JSX: {props.icon && <>{props.icon}</>}.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_REACTIVE_IN_A_HOLE

An expression in a view follows a prop that changes and gives a Reactive or UI state, which would not be followed in turn.

Fix: Make that Reactive in the component's Effect, from the same source, and give the view its value.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_NO_VALUE_NOW

A handler read a prop that has no value to read at once, such as one made from a SubscriptionRef or a Stream.

Fix: Read it in an Effect the component returns as the handler, or make it with Reactive.fromStream, which holds the last value.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_COMPONENT_OUTSIDE_A_VIEW

A component was written in JSX that is not drawn by a component, so it has no services to run with.

Fix: Put the component's JSX in a view: a plain function, or the last step of an Effect component.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_NO_PAGE_ON_SERVER

There is no page on a server.

Fix: Do not measure, focus or scroll while rendering on the server. Do it in a handler or after the browser has taken over.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_NOT_ON_SCREEN

A test expected something and the screen never showed it.

Fix: Check the role and name asked for against what the view draws, and that the data it needs was provided in the test's layer.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_PLAY_NOT_SETTLED

A Play test waited for the page to stop changing, and it kept changing.

Fix: Look for work that never ends without waiting on time: a loop that writes on every round, or a stream that never pauses. Work that waits on time is moved with TestClock.adjust and does not keep a page from settling.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_PLAY_NOT_ON_PAGE

A Play test asked for something by role and name, and the settled page did not have it.

Fix: Check the role and name against what the view draws, and that the test's layer answers what the page needs. A Play waits only until the page settles; time that has to pass is moved with TestClock.adjust first.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_REPLAY_DIVERGED

A recorded session was replayed against the store, and one of its steps made a different state than it did when it was recorded.

Fix: Read the step the report names, and the recorded and replayed states beside it. If the change is a bug, fix the action's reducer. If the new state is right, record the session again from the devtools.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_REPLAY_UNREADABLE

A recorded session holds a state or payload that the store's schemas no longer read.

Fix: The store's state or that action's payload schema changed since the session was recorded. Record it again, or keep the old shape readable with a Schema transformation.

Reported by: The running app: an error's message, or an entry in the log.

#### SPAR_NEEDLESS_WAIT

A query that takes no input was given one, such as a value made from another query. It would wait for that value for nothing, so it does not compile: the argument is not assignable to parameter of type 'void' (TS2345).

Fix: Ask for it with no argument, yield* TheQuery.ask(), so it starts with the others. Give a query an input made from another query's value only when its request needs that value.

Reported by: The TypeScript compiler, in the text of a type error.

#### SPAR_UNHANDLED_FAILURE

Query.valueOf was given a query that can fail. It reads only the value, so a failure would show as nothing at all, as if still loading. It does not compile: the handle is not assignable to SPAR_UNHANDLED_FAILURE (TS2345).

Fix: Say what the view shows when it fails: Query.shown(handle, { loading, failed, loaded }) for every state, or Query.valueOr(handle, (error) => fallback) for a value to use in its place. Query.valueOf is for queries whose failure is Schema.Never.

Reported by: The TypeScript compiler, in the text of a type error.

#### SPAR_REDUCER_STATE_UNTYPED

A store action's reducer has no type on its state parameter, so the store's state is unknown. The compiler then also says a command comes from an index signature (TS4111) or is possibly undefined (TS2722).

Fix: Give the reducer its state type: Store.action(Payload, (state: State, payload) => ...). Every reducer in the store needs it.

Reported by: The TypeScript compiler, in the text of a type error.

#### SPAR_ROUTE_UNDER_CLOSED

A route was declared under a route that does not end with /*.

Fix: End the parent route's path with /* so it is a layout that has routes under it.

Reported by: The TypeScript compiler, in the text of a type error.

#### SPAR_TOOL_NO_STORE

An agent asked about a store the open app does not have.

Fix: Call list_stores for the ones there are.

Reported by: The agents' server, as the reason a tool call failed.

#### SPAR_TOOL_NO_COMPONENT

An agent asked about a place where no component is mounted.

Fix: Call list_components for the ones there are.

Reported by: The agents' server, as the reason a tool call failed.

#### SPAR_TOOL_NO_UI_STATE

An agent set UI state that is not there, or with a value that does not fit its Schema.

Fix: Call get_ui_state for each component's UI state by path and name, and send a value of the same shape.

Reported by: The agents' server, as the reason a tool call failed.

#### SPAR_TOOL_NO_TOOL

The shell command named a tool the agents' server does not have.

Fix: Run "tools" to list the ones there are.

Reported by: The agents' server, as the reason a tool call failed.

#### SPAR_TOOL_NO_PAGE

An agent chose a page that is not open.

Fix: Call list_pages for the ones there are.

Reported by: The agents' server, as the reason a tool call failed.

#### HOUSE_NO_LOOPS

A for, for-in, for-of, while or do-while loop.

Fix: Use Array methods, Effect.forEach or recursion.

Reported by: The linter, as house(no-loops), with the file and line.

#### HOUSE_NO_LET

A let or var declaration.

Fix: Use const. Where a value is built in steps, give each step its own name or use a reduce.

Reported by: The linter, as house(no-let), with the file and line.

#### HOUSE_NO_MUTATION

A property assignment, Object.assign onto an existing value, or a method that changes an array in place.

Fix: Build a new value: spread into a new object or array, or use toSorted, toReversed and the like.

Reported by: The linter, as house(no-mutation), with the file and line.

#### HOUSE_NO_COMMENTS

A comment in the code.

Fix: Remove it and let names, types and structure carry the meaning.

Reported by: The linter, as house(no-comments), with the file and line.

#### HOUSE_NO_NESTED_IF

An if inside an if.

Fix: Use guard clauses that return early, or move the inner condition into a named helper.

Reported by: The linter, as house(no-nested-if), with the file and line.

#### HOUSE_NO_MULTILINE_LOGICAL

A chain of && or || that runs over several lines.

Fix: Move the condition into a named helper made of one-line guard clauses.

Reported by: The linter, as house(no-multiline-logical), with the file and line.

#### HOUSE_NO_CASTS

A type cast (as, or an angle-bracket assertion).

Fix: Restructure until it typechecks: decode with a Schema, narrow with a guard, or fix the type at its source.

Reported by: The linter, as house(no-casts), with the file and line.

#### HOUSE_DETERMINISTIC

Date, Date.now, Math.random or crypto used directly.

Fix: Use DateTime and the Clock and Crypto services, so time and randomness can be set in a test.

Reported by: The linter, as house(deterministic), with the file and line.

#### HOUSE_RUN_AT_ENTRY_ONLY

Effect.run* or runMain outside an entry point.

Fix: Return the Effect and let src/main.ts, or a file in scripts/ or tools/, run it.

Reported by: The linter, as house(run-at-entry-only), with the file and line.

#### HOUSE_NO_GEN_WRAPPER

A function whose whole body returns Effect.gen.

Fix: Write it as Effect.fn or Effect.fnUntraced.

Reported by: The linter, as house(no-gen-wrapper), with the file and line.


# What is not done

Two things need a person or a device. The rest of the list is small and is written down so nobody
has to find it.

1. **A screen reader.** axe audits every story and every step of the proof app, and the proof
   app's walkthrough compares what the browser hands to assistive technology (roles, names and
   states, in reading order) with the copies in `apps/sidebar/spoken`, in all three engines. It
   also checks that a dialog takes focus when it opens and gives it back when it closes, and that a
   toast sits in a live region. None of that hears what VoiceOver, NVDA or TalkBack says or when.
   Unblocked by: a person listening through the stories and the proof app.
2. **Real phones and tablets.** Every browser test runs in desktop builds of Chromium, Firefox and
   WebKit at phone, tablet and desktop sizes. Only a physical device can show:
   - dragging a row or a section with a finger (the tests fire drag events directly; a touch drag
     starts with a long press), though the move buttons and the row menu do the same job;
   - whether the on-screen keyboard covers a dialog's field or its error message;
   - menus, tooltips and dialogs against a real phone viewport (the collapsing address bar, the
     notch and home bar insets, pinch zoom);
   - tooltips, which open on hover or focus, on a screen with no hover;
   - Mobile Safari itself, since the WebKit tested is the desktop Linux build;
   - speed and memory on phone hardware;
   - going offline for real (airplane mode, a tab put in the background and brought back);
   - VoiceOver or TalkBack driven by touch.

   Unblocked by: a device, or a device farm, to run the same suites on.

Built since, and smaller than they sound, but not done:

- **Generated ids in `@spar/ui` come from a counter, not a store.** A tooltip or a listbox asks
  for an id when it mounts. Decided to leave it: an id is not state anyone would rewind to, and an
  action for every id would bury the log. Toasts did move to a store.
- **A fork lives in the page.** A saved store's saved state is not rewritten by a fork, so a reload
  returns to what was saved. Decided not to build keeping forks on the device as a leftover: a
  parked branch holds each store's state in memory as a way to resume it, and to save it the
  branches would have to become plain data that every kind of store can be loaded from, saved
  ones and ones with an outbox included. A store's log can be exported and loaded again, which is
  the way to keep one today.
- **The showcase is not drawn on the server.** `apps/ssr` shows server rendering, with a routed
  page and queries. Decided not to do it for `apps/sidebar` as a leftover: its board is a store
  kept on the device, so the server cannot know what the browser will show, and taking over a
  server-drawn page whose data then changes under it needs a rule Spar does not have yet (which
  wins, and when the swap is shown).
- **What a JSX child needs is checked by the build, not by the types.** TypeScript gives every JSX
  expression one type, so the Vite build reads the code instead (`SPAR_CHILD_NEEDS_A_SERVICE`). It
  follows components across files and reads the layer given to `App.mount`, but not through
  everything code can do: a layer built by a function declaration, a component from a package, or
  a service reached only through `Effect.service` is not seen, and such a child still fails when
  it mounts. The Bun plugin checks one file at a time.
- **The bundle is large and starts slower than Solid's.** In the published benchmark the app loads
  60.6 kB gzipped at start (Solid 6.1 kB, React 68.0 kB). About 35 kB is the floor
  any Effect front end pays; the start-up time is the browser parsing and running that bundle, not
  any one slow function (`docs/benchmarks.md`). `bun run --cwd apps/bench startup` profiles it:
  on sthdev, Spar waits about 4.7 ms longer than Solid while its 200 kB bundle (minified) loads and
  compiles, then runs about 9 ms of script under the profiler against Solid's 1 ms, spread across
  Effect's module set-up and the first mount. Nothing in it waits on a timer or a frame.

The joined trace has been looked up in Tempo: run with `OTLP_ENDPOINT` set, one form submit in the
proof app came back from Tempo as one trace with spans from the page and from the backend under one
root, both send attempts included. `sidebar:traced` prints the trace id to look up.

To record the accessibility trees again after a deliberate change to the proof app's markup, run
the walkthrough with `SPOKEN=write` and read the diff.


# Worked examples from the showcase

Every file below is in the repo as shown and is built, linted and tested by `bun run check`.

## apps/sidebar/src/api.ts

The contract the page and the backend share: one RPC group, its payloads and its errors.

```ts
import { Schema } from "effect"
import { Rpc, RpcGroup } from "effect/rpc"

export class ServerUnreachable extends Schema.TaggedError<
  ServerUnreachable,
  { readonly brand: unique symbol }
>()("ServerUnreachable", {}) {
  override get message() {
    return "The server did not answer. Your change is saved here and will be sent again."
  }
}

export class NoRecord extends Schema.TaggedError<NoRecord, { readonly brand: unique symbol }>()(
  "NoRecord",
  { agent: Schema.String },
) {
  override get message() {
    return `The server has no record of ${this.agent} yet.`
  }
}

export const Started = Schema.Struct({ name: Schema.String, key: Schema.String })

export type Started = typeof Started.Type

export const User = Schema.Struct({
  id: Schema.Int,
  name: Schema.String,
  email: Schema.String,
})

export type User = typeof User.Type

export const people: ReadonlyArray<User> = [
  { id: 121, name: "Ada Lovelace", email: "ada@example.com" },
  { id: 122, name: "Grace Hopper", email: "grace@example.com" },
  { id: 123, name: "Alan Turing", email: "alan@example.com" },
  { id: 124, name: "Edsger Dijkstra", email: "edsger@example.com" },
]

export const Found = Schema.Struct({
  label: Schema.String,
  authorId: Schema.NullOr(Schema.String),
})

export type Found = typeof Found.Type

export const found = (kind: string, id: string): Found => ({
  label: `${kind} ${id}`,
  authorId: kind === "report" ? `author-of-${id}` : null,
})

export class Agents extends RpcGroup.make(
  Rpc.make("Describe", {
    payload: { name: Schema.String },
    success: Started,
    error: NoRecord,
  }),
  Rpc.make("Start", {
    payload: { name: Schema.String, idempotencyKey: Schema.String },
    error: ServerUnreachable,
  }),
  Rpc.make("Started", { success: Schema.Array(Schema.String) }),
  Rpc.make("Users", { success: Schema.Array(User) }),
  Rpc.make("Lookup", { payload: { kind: Schema.String, id: Schema.String }, success: Found }),
) {}
```

## apps/sidebar/server/handlers.ts

The backend's handlers for that contract.

```ts
import { Effect, Ref } from "effect"
import { Agents, NoRecord, ServerUnreachable, found, people } from "../src/api.ts"
import type { Started } from "../src/api.ts"

export const AgentsLive = Agents.toLayer(
  Effect.gen(function* () {
    const seen = yield* Ref.make<ReadonlyArray<Started>>([])
    const attempts = yield* Ref.make(0)

    const start = Effect.fn("Agents.start")(function* (name: string, idempotencyKey: string) {
      const attempt = yield* Ref.updateAndGet(attempts, (count) => count + 1)

      yield* Effect.annotateCurrentSpan({ "agent.name": name, "idempotency.key": idempotencyKey })
      yield* Effect.sleep("50 millis")

      if (attempt % 2 === 1) return yield* new ServerUnreachable()

      yield* Ref.update(seen, (all) => [
        ...all.filter((known) => known.key !== idempotencyKey),
        { name, key: idempotencyKey },
      ])
    })

    const describe = Effect.fn("Agents.describe")(function* (name: string) {
      const all = yield* Ref.get(seen)

      return yield* Effect.mapError(
        Effect.fromNullishOr(all.findLast((known) => known.name === name)),
        () => new NoRecord({ agent: name }),
      )
    })

    return {
      Start: ({ name, idempotencyKey }) => start(name, idempotencyKey),
      Describe: ({ name }) => describe(name),
      Started: () => Effect.map(Ref.get(seen), (all) => all.map((known) => known.key)),
      Lookup: ({ kind, id }) =>
        Effect.as(Effect.sleep("150 millis"), found(kind, id)).pipe(
          Effect.withSpan(`Agents.lookup ${kind}`),
        ),
      Users: () =>
        Effect.as(Effect.sleep("40 millis"), people).pipe(Effect.withSpan("Agents.users")),
    }
  }),
)
```

## apps/sidebar/src/server/Server.ts

The page's side of the backend: a service whose remote layer is a `Backend.rpc` client, and an in-memory stand-in used when there is no backend.

```ts
import { Context, Effect, Layer, Ref } from "effect"
import type { HttpClient } from "effect/http"
import { Backend } from "spar"
import { Agents, NoRecord, ServerUnreachable, found, people } from "../api.ts"
import type { Found, Started, User } from "../api.ts"

export { NoRecord, ServerUnreachable }

export class Server extends Context.Service<
  Server,
  {
    readonly start: (name: string, idempotencyKey: string) => Effect.Effect<void, ServerUnreachable>
    readonly started: Effect.Effect<ReadonlyArray<string>>
    readonly describe: (name: string) => Effect.Effect<Started, NoRecord | ServerUnreachable>
    readonly users: Effect.Effect<ReadonlyArray<User>, ServerUnreachable>
    readonly lookup: (kind: string, id: string) => Effect.Effect<Found, ServerUnreachable>
  }
>()("sidebar/Server") {
  static readonly layer = Layer.effect(
    Server,
    Effect.gen(function* () {
      const seen = yield* Ref.make<ReadonlyArray<Started>>([])
      const attempts = yield* Ref.make(0)

      const describe = Effect.fn("Server.describe")(function* (name: string) {
        const all = yield* Ref.get(seen)

        return yield* Effect.mapError(
          Effect.fromNullishOr(all.findLast((known) => known.name === name)),
          () => new NoRecord({ agent: name }),
        )
      })

      const start = Effect.fn("Server.start")(function* (name: string, idempotencyKey: string) {
        const attempt = yield* Ref.updateAndGet(attempts, (count) => count + 1)

        yield* Effect.annotateCurrentSpan({ "agent.name": name, "idempotency.key": idempotencyKey })
        yield* Effect.sleep("150 millis")

        if (attempt % 2 === 1) return yield* new ServerUnreachable()

        yield* Ref.update(seen, (all) => [
          ...all.filter((known) => known.key !== idempotencyKey),
          { name, key: idempotencyKey },
        ])
      })

      return Server.of({
        start,
        started: Effect.map(Ref.get(seen), (all) => all.map((known) => known.key)),
        describe,
        users: Effect.as(Effect.sleep("40 millis"), people),
        lookup: (kind, id) => Effect.as(Effect.sleep("150 millis"), found(kind, id)),
      })
    }),
  )

  static readonly layerRemote = (url: string): Layer.Layer<Server, never, HttpClient.HttpClient> =>
    Layer.effect(
      Server,
      Effect.gen(function* () {
        const agents = yield* Backend.rpc(Agents, url)

        return Server.of({
          start: (name, idempotencyKey) =>
            Effect.catchTag(agents.Start({ name, idempotencyKey }), "RpcClientError", () =>
              Effect.fail(new ServerUnreachable()),
            ),
          started: Effect.orElseSucceed(agents.Started(), () => []),
          describe: (name) =>
            Effect.catchTag(agents.Describe({ name }), "RpcClientError", () =>
              Effect.fail(new ServerUnreachable()),
            ),
          users: Effect.catchTag(agents.Users(), "RpcClientError", () =>
            Effect.fail(new ServerUnreachable()),
          ),
          lookup: (kind, id) =>
            Effect.catchTag(agents.Lookup({ kind, id }), "RpcClientError", () =>
              Effect.fail(new ServerUnreachable()),
            ),
        })
      }),
    )
}
```

## apps/sidebar/src/routes.ts

Routes are values with a Schema for their params.

```ts
import { Schema } from "effect"
import { Router } from "spar"

export const home = Router.route("/")

export const agentRoute = Router.route("/agents/:id", Schema.Struct({ id: Schema.String }))
```

## apps/sidebar/src/BoardStore.ts

An app-wide store: state Schema, actions, selectors, and an outbox for what must reach the server.

```ts
import { Context, Effect, Layer, Schema } from "effect"
import { Outbox, Store } from "spar"
import {
  Agent,
  AgentId,
  Board,
  Space,
  SpaceId,
  agentNudged,
  agentPlaced,
  agentPlacedBefore,
  spaceNudged,
  spacePlacedBefore,
  toggled,
} from "./domain.ts"
import { Server } from "./server/Server.ts"

const agent = (id: string, name: string, given: Partial<Agent>): Agent => ({
  id: AgentId.make(id),
  name,
  status: "idle",
  pinned: false,
  spaceId: null,
  tags: [],
  ...given,
})

const hangar = SpaceId.make("space-1")

const homelab = SpaceId.make("space-2")

const initialState: Board = {
  agents: [
    agent("agent-1", "Release notes", { status: "blocked", spaceId: hangar, tags: ["docs"] }),
    agent("agent-2", "Flaky test hunt", { status: "working", spaceId: hangar }),
    agent("agent-3", "Backup check", { status: "done", spaceId: homelab, tags: ["ops"] }),
    agent("agent-5", "Inbox triage", { status: "working", pinned: true }),
    agent("agent-4", "Trip planning", { status: "idle" }),
  ],
  spaces: [
    { id: hangar, name: "Hangar" },
    { id: homelab, name: "Homelab" },
  ],
  collapsed: [],
  nextNumber: 6,
}

const withAgent = (board: Board, id: AgentId, change: (agent: Agent) => Agent): Board => ({
  ...board,
  agents: board.agents.map((found) => (found.id === id ? change(found) : found)),
})

export class BoardStore extends Store.Tag<BoardStore>()("sidebar/BoardStore", {
  state: Board,
  initialState,
  actions: {
    started: Store.action(Schema.Struct({ name: Schema.String }), (board: Board, { name }) => ({
      ...board,
      agents: [agent(`agent-${board.nextNumber}`, name, { status: "working" }), ...board.agents],
      nextNumber: board.nextNumber + 1,
    })),
    pinToggled: Store.action(Schema.Struct({ id: AgentId }), (board: Board, { id }) =>
      withAgent(board, id, (found) => ({ ...found, pinned: !found.pinned })),
    ),
    moved: Store.action(
      Schema.Struct({ id: AgentId, spaceId: Schema.NullOr(SpaceId) }),
      (board: Board, { id, spaceId }) => withAgent(board, id, (found) => ({ ...found, spaceId })),
    ),
    tagged: Store.action(
      Schema.Struct({ id: AgentId, tags: Schema.Array(Schema.String) }),
      (board: Board, { id, tags }) => withAgent(board, id, (found) => ({ ...found, tags })),
    ),
    spaceAdded: Store.action(Schema.Struct({ name: Schema.String }), (board: Board, { name }) => ({
      ...board,
      spaces: [...board.spaces, { id: SpaceId.make(`space-${board.nextNumber}`), name }],
      nextNumber: board.nextNumber + 1,
    })),
    agentDropped: Store.action(
      Schema.Struct({ id: AgentId, section: Schema.String, before: Schema.NullOr(AgentId) }),
      (board: Board, { id, section, before }) =>
        before === null
          ? agentPlaced(board, id, section, board.agents.length)
          : agentPlacedBefore(board, id, before),
    ),
    agentNudged: Store.action(
      Schema.Struct({ id: AgentId, by: Schema.Int }),
      (board: Board, { id, by }) => agentNudged(board, id, by),
    ),
    spaceDropped: Store.action(
      Schema.Struct({ id: SpaceId, before: Schema.String }),
      (board: Board, { id, before }) => spacePlacedBefore(board, id, before),
    ),
    spaceNudged: Store.action(
      Schema.Struct({ id: SpaceId, by: Schema.Int }),
      (board: Board, { id, by }) => spaceNudged(board, id, by),
    ),
    sectionToggled: Store.action(
      Schema.Struct({ key: Schema.String }),
      (board: Board, { key }) => ({
        ...board,
        collapsed: toggled(board.collapsed, key),
      }),
    ),
  },
  selectors: {
    board: Store.selector(Board, (board: Board) => board),
    spaces: Store.selector(Schema.Array(Space), (board: Board) => board.spaces),
    agents: Store.selector(Schema.Array(Agent), (board: Board) => board.agents),
  },
}) {}

const Started = Schema.Struct({ name: Schema.String })

export class AgentStarts extends Context.Service<
  AgentStarts,
  { readonly start: (name: string) => Effect.Effect<void> }
>()("sidebar/AgentStarts") {
  static readonly layer = Layer.effect(
    AgentStarts,
    Effect.gen(function* () {
      const store = yield* BoardStore
      const server = yield* Server
      const queued = yield* Outbox.channel("sidebar/agents/started", Started, ({ name }, key) =>
        server.start(name, key),
      )

      return AgentStarts.of({
        start: Effect.fn("AgentStarts.start")(function* (name: string) {
          yield* store.commands.started({ name })
          yield* queued({ name })
        }),
      })
    }),
  )
}

export const BoardStoreLive = AgentStarts.layer.pipe(Layer.provideMerge(BoardStore.layerSaved))
```

## apps/sidebar/src/Notes.tsx

A component that yields a form Effect of its own (`drafting`) and a store declared beside it, shipped as one unit. It is mounted twice in the app and each place has its own notes.

```tsx
import { Effect, Schema } from "effect"
import { Events, Form, Store, View } from "spar"
import { SubmitButton, TextField } from "@spar/ui"

const Note = Schema.Struct({ id: Schema.Int, text: Schema.String })

type Note = typeof Note.Type

const State = Schema.Struct({ notes: Schema.Array(Note) })

type State = typeof State.Type

const counted = (state: State): string =>
  state.notes.length === 1 ? "1 note" : `${state.notes.length} notes`

export class NotesStore extends Store.Tag<NotesStore>()("sidebar/Notes", {
  state: State,
  initialState: { notes: [] },
  actions: {
    added: Store.action(Schema.String, (state: State, text) => ({
      notes: [...state.notes, { id: state.notes.length + 1, text }],
    })),
  },
  selectors: {
    notes: Store.selector(Schema.Array(Note), (state: State) => state.notes),
    count: Store.selector(Schema.String, counted),
  },
}) {}

const Draft = Schema.Struct({
  text: Schema.String.check(Schema.makeFilter((text) => text.trim().length > 0 || "Write a note")),
})

const drafting = (onAdd: (text: string) => Effect.Effect<void>) =>
  Effect.map(Form.make(Draft, { text: "" }), (form) => ({
    field: form.field("text"),
    busy: form.submitting,
    onSubmit: form.submitThen(({ text }) => onAdd(text.trim()), form.reset),
  }))

const NotesPanel = Effect.fn("NotesPanel")(
  function* ({ id, title }: { readonly id: string; readonly title: string }) {
    const store = yield* NotesStore

    return {
      id,
      title,
      count: store.select.count,
      notes: store.select.notes,
      ...(yield* drafting(store.commands.added)),
    }
  },
  Effect.map(
    View.of((props) => (
      <section class="notes" aria-label={props.title}>
        <h2>{props.title}</h2>
        <p>
          <output aria-label={`${props.title} count`}>{props.count}</output>
        </p>
        <ul>
          {props.notes.map((note) => (
            <li key={note.id}>{note.text}</li>
          ))}
        </ul>
        <form aria-label={`Add to ${props.title}`} onSubmit={Events.prevent(props.onSubmit)}>
          <TextField
            id={props.id}
            label="Note"
            hint={`Kept in ${props.title}`}
            type="text"
            field={props.field}
          />
          <SubmitButton label="Add note" busy={props.busy} />
        </form>
      </section>
    )),
  ),
)

export const Notes = NotesStore.with(NotesPanel)
```

## apps/sidebar/src/ResetCounterStore.ts

A store that is a state machine: Foldkit's counter with a delayed reset. Add 1 is refused while resetting, whoever sends it.

```ts
import { Duration, Effect, Schema } from "effect"
import { Store } from "spar"

const State = Schema.Struct({
  count: Schema.Finite,
  resetDuration: Schema.Finite,
})

type State = typeof State.Type

const initialState: State = { count: 0, resetDuration: 2 }

export class ResetCounterStore extends Store.Tag<ResetCounterStore>()("sidebar/ResetCounter", {
  state: State,
  initialState,
  actions: {
    incremented: Store.action(Schema.Void, (state: State): State => ({
      ...state,
      count: state.count + 1,
    })),
    resetDurationChanged: Store.action(Schema.Finite, (state: State, seconds: number): State => ({
      ...state,
      resetDuration: Math.max(0, seconds),
    })),
  },
  selectors: {
    count: Store.selector(Schema.Finite, (state: State) => state.count),
    resetDuration: Store.selector(Schema.Finite, (state: State) => state.resetDuration),
  },
  tasks: {
    reset: Store.task(Schema.Void, {
      result: Schema.Void,
      run: (_: void, state: State) => Effect.sleep(Duration.seconds(state.resetDuration)),
      finish: (state: State): State => ({ ...state, count: 0 }),
      mode: "switch",
      refuses: ["incremented", "reset"],
    }),
  },
}) {}
```

## apps/sidebar/src/ResetCounter.tsx

Its component, which yields the store. The buttons are never disabled; the store decides.

```tsx
import { Effect, Schema } from "effect"
import { Events, UiState, View } from "spar"
import { ResetCounterStore } from "./ResetCounterStore.ts"

const delayed = Effect.fnUntraced(function* () {
  const store = yield* ResetCounterStore
  const saved = yield* store.select.resetDuration.get
  const delay = yield* UiState.make("delay", Schema.String, String(saved))

  return {
    delay,
    onDelay: (typed: string) => [
      UiState.set(delay, typed),
      store.commands.resetDurationChanged(Number(typed)),
    ],
  }
})

const ResetCounterPanel = Effect.fn("ResetCounterPanel")(
  function* () {
    const store = yield* ResetCounterStore
    const onIncrement = store.commands.incremented()

    yield* Events.onWindow("keydown", (event) => (event.key === "+" ? onIncrement : []))

    return {
      count: store.select.count,
      resetting: store.running.reset,
      onIncrement,
      onReset: store.tasks.reset(),
      ...(yield* delayed()),
    }
  },
  Effect.map(
    View.of((props) => (
      <section class="reset-counter" aria-label="Counter">
        <h2>Counter</h2>
        <p>
          <output aria-label="Count">{props.count}</output>{" "}
          <output aria-label="Counter status">{props.resetting ? "Resetting" : "Counting"}</output>
        </p>
        <p>
          <button type="button" class="spar-button" onClick={props.onIncrement}>
            Add 1
          </button>{" "}
          <button type="button" class="spar-button spar-quiet" onClick={props.onReset}>
            Reset after a delay
          </button>
        </p>
        <label>
          Delay in seconds{" "}
          <input
            type="number"
            min="0"
            value={props.delay}
            onInput={(event) => props.onDelay(event.currentTarget.value)}
          />
        </label>
        <p class="hint">
          The + key adds 1 too. While the reset runs, the store refuses Add 1 and a second reset:
          the reset is one task of the store, and it names what it refuses.
        </p>
      </section>
    )),
  ),
)

export const ResetCounter = ResetCounterStore.with(ResetCounterPanel)
```

## apps/sidebar/src/People.ts

Server data in a query store, a second store for the selection, and Export CSV as an Effect that reads the people from the query store itself.

```ts
import { Effect, Schema } from "effect"
import { Query, Store } from "spar"
import { ServerUnreachable, User } from "./api.ts"
import { Server } from "./server/Server.ts"

export class UsersQuery extends Query.Tag<UsersQuery>()("sidebar/Users", {
  input: Schema.Void,
  success: Schema.Array(User),
  failure: ServerUnreachable,
  load: () => Effect.flatMap(Effect.service(Server), (server) => server.users),
  staleAfter: "30 seconds",
}) {}

const State = Schema.Struct({
  selected: Schema.Array(Schema.Int),
  csv: Schema.NullOr(Schema.String),
  problem: Schema.String,
})

type State = typeof State.Type

const initialState: State = { selected: [], csv: null, problem: "" }

const toggled = (selected: ReadonlyArray<number>, id: number): ReadonlyArray<number> =>
  selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]

export class PeopleStore extends Store.Tag<PeopleStore>()("sidebar/People", {
  state: State,
  initialState,
  actions: {
    toggled: Store.action(Schema.Int, (state: State, id: number): State => ({
      ...state,
      selected: toggled(state.selected, id),
    })),
    nothingToExport: Store.action(Schema.Void, (state: State): State => ({
      ...state,
      problem: "Select at least one person first",
    })),
    exported: Store.action(Schema.String, (state: State, csv: string): State => ({
      ...state,
      csv,
      problem: "",
    })),
  },
  selectors: {
    selected: Store.selector(Schema.Array(Schema.Int), (state: State) => state.selected),
    problem: Store.selector(Schema.String, (state: State) => state.problem),
    csv: Store.selector(Schema.String, (state: State) => state.csv ?? ""),
    download: Store.selector(Schema.String, (state: State) =>
      state.csv === null ? "" : `data:text/csv;charset=utf-8,${encodeURIComponent(state.csv)}`,
    ),
  },
}) {}

export const csvOf = (users: ReadonlyArray<User>, selected: ReadonlyArray<number>): string =>
  ["name,email", ...users.filter((user) => selected.includes(user.id)).map(lineOf)].join("\n")

const lineOf = (user: User): string => `${user.name},${user.email}`

export const exportCsv = Effect.fn("People.exportCsv")(function* () {
  const people = yield* PeopleStore
  const selected = yield* people.select.selected.get

  if (selected.length === 0) return yield* people.commands.nothingToExport()

  const loaded = yield* UsersQuery.read()

  yield* people.commands.exported(csvOf(loaded ?? [], selected))
})
```

## apps/sidebar/src/PeoplePanel.tsx

The people table, its rows a keyed list made with Reactive.mapBy.

```tsx
import { Effect, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { View } from "spar"
import type { User } from "./api.ts"
import { PeopleStore, UsersQuery, exportCsv } from "./People.ts"

const statusOf = <A, E>(result: AsyncResult.AsyncResult<A, E>): string =>
  result.waiting
    ? "Loading"
    : AsyncResult.match(result, {
        onInitial: () => "Waiting",
        onFailure: () => "Could not load",
        onSuccess: () => "Loaded",
      })

const peopleIn = <E,>(
  result: AsyncResult.AsyncResult<ReadonlyArray<User>, E>,
): ReadonlyArray<User> => Option.getOrElse(AsyncResult.value(result), () => [])

const exporting = Effect.fnUntraced(function* () {
  const services = yield* Effect.context<PeopleStore | UsersQuery>()

  return { onExport: Effect.provideContext(exportCsv(), services) }
})

const PeoplePanel = Effect.fn("PeoplePanel")(
  function* () {
    const users = yield* UsersQuery.ask()
    const people = yield* PeopleStore

    return {
      users: users.result,
      refetch: users.refetch,
      selected: people.select.selected,
      onToggle: people.commands.toggled,
      csv: people.select.csv,
      download: people.select.download,
      problem: people.select.problem,
      ...(yield* exporting()),
    }
  },
  Effect.map(
    View.of((props) => (
      <section class="people" aria-label="People">
        <h2>People</h2>
        <p>
          <output aria-label="People status">{statusOf(props.users)}</output>,{" "}
          <output aria-label="People selected">{`${props.selected.length} selected`}</output>
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Pick</th>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
            </tr>
          </thead>
          <tbody>
            {peopleIn(props.users).map((user) => (
              <tr key={user.id} data-selected={props.selected.includes(user.id)}>
                <td>
                  <input
                    type="checkbox"
                    id={`person-${user.id}`}
                    checked={props.selected.includes(user.id)}
                    onChange={() => props.onToggle(user.id)}
                  />
                </td>
                <td>
                  <label for={`person-${user.id}`}>{user.name}</label>
                </td>
                <td>{user.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <button type="button" class="spar-button" onClick={props.onExport}>
            Export CSV
          </button>{" "}
          <button type="button" class="spar-button spar-quiet" onClick={props.refetch}>
            Load again
          </button>
        </p>
        <p>
          <output aria-label="Export problem">{props.problem}</output>
        </p>
        <output class="csv" aria-label="Exported CSV">
          {props.csv}
        </output>
        <p>
          <a href={props.download} download="people.csv">
            Download people.csv
          </a>
        </p>
      </section>
    )),
  ),
)

export const People = UsersQuery.beside(PeopleStore.with(PeoplePanel))
```

## apps/sidebar/test/people.test.ts

Tests of the export: the file, what it says with nobody selected, one trace for the click and the result.

```ts
import { describe, expect, it } from "@effect/vitest"
import { Effect, Layer, Option, Ref } from "effect"
import { AsyncResult } from "effect/reactivity"
import { SecureRandom } from "effect/crypto"
import { TestClock } from "effect/testing"
import { State, Timeline } from "spar"
import { PeopleStore, UsersQuery, csvOf, exportCsv } from "../src/People.ts"
import { people } from "../src/api.ts"
import { Server } from "../src/server/Server.ts"

const opened = Effect.gen(function* () {
  const noted = yield* Ref.make<ReadonlyArray<Timeline.Noted>>([])
  const built = yield* Layer.build(
    PeopleStore.layer.pipe(
      Layer.provideMerge(UsersQuery.live),
      Layer.provideMerge(State.layer),
      Layer.provide(
        Layer.mergeAll(
          Server.layer,
          SecureRandom.layerWebCrypto,
          Layer.succeed(
            Timeline.Recorder,
            Option.some((seen: Timeline.Noted) => Ref.update(noted, (all) => [...all, seen])),
          ),
        ),
      ),
    ),
  )

  return {
    built,
    noted,
    store: yield* Effect.provide(Effect.service(PeopleStore), built),
  }
})

describe("people: server data in a store, used by another store's action", () => {
  it.effect("Export CSV takes only the selection and reads the emails from the users store", () =>
    Effect.gen(function* () {
      const { built, noted, store } = yield* opened
      const users = yield* Effect.provide(UsersQuery.ask(), built)

      yield* TestClock.adjust("40 millis")
      expect(Option.getOrNull(AsyncResult.value(yield* users.result.get))).toEqual(people)

      yield* store.commands.toggled(123)
      yield* store.commands.toggled(124)
      yield* store.commands.toggled(121)
      yield* store.commands.toggled(124)
      const clicked = yield* Effect.withSpan(
        Effect.flatMap(Effect.currentSpan, (span) =>
          Effect.as(Effect.provide(exportCsv(), built), span.traceId),
        ),
        "a click on Export CSV",
      )

      expect(yield* store.select.csv.get).toBe(
        "name,email\nAda Lovelace,ada@example.com\nAlan Turing,alan@example.com",
      )
      expect(yield* store.select.download.get).toContain("data:text/csv;charset=utf-8,name%2Cemail")

      const moments = yield* Ref.get(noted)
      const made = moments.find((seen) => seen.name === "sidebar/People/exported")

      expect(clicked).toHaveLength(32)
      expect(made?.traceId).toBe(clicked)
    }),
  )

  it.effect("with nobody selected the export says so, and nothing is produced", () =>
    Effect.gen(function* () {
      const { built, store } = yield* opened

      yield* Effect.provide(exportCsv(), built)

      expect(yield* store.select.problem.get).toBe("Select at least one person first")
      expect([yield* store.select.csv.get, yield* store.select.download.get]).toEqual(["", ""])
    }),
  )

  it("the file has a header and one line for each selected person, in the table's order", () => {
    expect(csvOf(people, [])).toBe("name,email")
    expect(csvOf(people, [124, 122])).toBe(
      "name,email\nGrace Hopper,grace@example.com\nEdsger Dijkstra,edsger@example.com",
    )
  })
})
```

## packages/spar/test/query.test.ts

Tests of a query store: one request at a time, stale time, failure, late answers, invalidation.

```ts
import { Query, Reactive, State, Store, Timeline, View } from "spar"
import { describe, expect, it } from "@effect/vitest"
import {
  Context,
  Deferred,
  Effect,
  Exit,
  Layer,
  MutableRef,
  Option,
  Ref,
  Schedule,
  Schema,
  Scope,
  SubscriptionRef,
  Tracer,
} from "effect"
import { SecureRandom } from "effect/crypto"
import { AsyncResult } from "effect/reactivity"
import { TestClock } from "effect/testing"
import * as Spans from "spar/devtools/spans"
import * as Testing from "spar/testing"
import { resultOf } from "../src/internal/queryResult.ts"
import { errorIn, statusIn, statusOf, valueIn, valueOf } from "./results.ts"
import { FeedView, OrdersView, ShelfView } from "./units.tsx"

const User = Schema.Struct({ id: Schema.Int, email: Schema.String })

type User = typeof User.Type

type Asked = {
  readonly what: string
  readonly answer: Deferred.Deferred<unknown, string>
}

class Directory extends Context.Service<
  Directory,
  {
    readonly asked: Ref.Ref<ReadonlyArray<Asked>>
    readonly users: Effect.Effect<ReadonlyArray<User>, string>
    readonly stock: Effect.Effect<number, string>
    readonly orders: (userId: number) => Effect.Effect<ReadonlyArray<string>, string>
  }
>()("test/Directory") {
  static readonly layer = Layer.effect(
    Directory,
    Effect.gen(function* () {
      const asked = yield* Ref.make<ReadonlyArray<Asked>>([])
      const waitFor = Effect.fnUntraced(function* <A>(
        what: string,
        schema: Schema.Codec<A, unknown>,
      ) {
        const answer = yield* Deferred.make<unknown, string>()

        yield* Ref.update(asked, (all) => [...all, { what, answer }])

        const given = yield* Deferred.await(answer)

        return yield* Effect.orDie(Schema.decodeUnknownEffect(schema)(given))
      })

      return Directory.of({
        asked,
        users: waitFor("users", Schema.Array(User)),
        stock: waitFor("stock", Schema.Finite),
        orders: (userId) => waitFor(`orders ${userId}`, Schema.Array(Schema.String)),
      })
    }),
  )
}

const directory = Effect.service(Directory)

class Users extends Query.Tag<Users>()("test/Users", {
  input: Schema.Void,
  success: Schema.Array(User),
  failure: Schema.String,
  load: () => Effect.flatMap(directory, (found) => found.users),
  staleAfter: "1 minute",
}) {}

class Stock extends Query.Tag<Stock>()("test/Stock", {
  input: Schema.Void,
  success: Schema.Finite,
  failure: Schema.String,
  load: () => Effect.flatMap(directory, (found) => found.stock),
}) {}

class LiveStock extends Query.Tag<LiveStock>()("test/LiveStock", {
  input: Schema.Void,
  success: Schema.Finite,
  failure: Schema.String,
  staleAfter: "0 millis",
  load: () => Effect.flatMap(directory, (found) => found.stock),
}) {}

class Orders extends Query.Tag<Orders>()("test/Orders", {
  input: Schema.Int,
  success: Schema.Array(Schema.String),
  failure: Schema.String,
  load: (userId: number) => Effect.flatMap(directory, (found) => found.orders(userId)),
  staleAfter: "1 minute",
}) {}

class Few extends Query.Tag<Few>()("test/Few", {
  input: Schema.Int,
  success: Schema.Array(Schema.String),
  failure: Schema.String,
  load: (userId: number) => Effect.flatMap(directory, (found) => found.orders(userId)),
  staleAfter: "1 minute",
  keepAtMost: 1,
  dropAfter: "1 hour",
}) {}

class Patient extends Query.Tag<Patient>()("test/Patient", {
  input: Schema.Void,
  success: Schema.Finite,
  failure: Schema.String,
  load: () => Effect.flatMap(directory, (found) => found.stock),
  retry: Schedule.recurs(1),
}) {}

const ada: User = { id: 1, email: "ada@example.com" }

const grace: User = { id: 2, email: "grace@example.com" }

const recording = (noted: Ref.Ref<ReadonlyArray<Timeline.Noted>>) =>
  Layer.succeed(
    Timeline.Recorder,
    Option.some((seen: Timeline.Noted) => Ref.update(noted, (all) => [...all, seen])),
  )

const opened = Effect.gen(function* () {
  const noted = yield* Ref.make<ReadonlyArray<Timeline.Noted>>([])
  const built = yield* Layer.build(
    Layer.mergeAll(Users.live, Stock.live, Orders.live, Few.live).pipe(
      Layer.provideMerge(Directory.layer),
      Layer.provideMerge(Layer.merge(SecureRandom.layerWebCrypto, recording(noted))),
      Layer.provideMerge(State.layer),
    ),
  )
  const found = yield* Effect.provide(directory, built)
  const whats = Effect.map(Ref.get(found.asked), (asked) => asked.map((each) => each.what))
  const settle = (what: string, exit: (waiting: Asked) => Effect.Effect<boolean>) =>
    Effect.flatMap(Ref.get(found.asked), (asked) =>
      Effect.andThen(
        Effect.forEach(asked.filter((each) => each.what === what).slice(-1), exit),
        Effect.yieldNow,
      ),
    )

  return {
    built,
    noted,
    whats,
    users: yield* Effect.provide(Effect.service(Users), built),
    answer: (what: string, value: unknown) =>
      settle(what, (waiting) => Deferred.succeed(waiting.answer, value)),
    refuse: (what: string, reason: string) =>
      settle(what, (waiting) => Deferred.fail(waiting.answer, reason)),
  }
})

const heldEntry = (
  status: "loading" | "loaded" | "failed",
  value: string | null,
  error: string | null,
) => ({
  status,
  value,
  error,
  loadedAt: 1,
  request: 1,
  input: null,
  traceId: "",
  spanId: "",
  unusedSince: null,
})

const readings = <A, E>(handle: Query.Handle<A, E>) =>
  Effect.map(handle.result.get, (result) => [
    statusIn(result),
    valueIn(result),
    errorIn(result),
    result.waiting,
  ])

const feedSays = (label: string) =>
  document.querySelector(`[aria-label="Feed ${label}"]`)?.textContent

const shows = (items: string, state: string, more: string) =>
  Testing.eventually(() =>
    expect([feedSays("items"), feedSays("state"), feedSays("more")]).toEqual([items, state, more]),
  )

const hidden = (state: string) =>
  Effect.sync(() => {
    Object.defineProperty(document, "visibilityState", { value: state, configurable: true })
    document.dispatchEvent(new Event("visibilitychange"))
  })

const connection = (type: string) => Effect.sync(() => window.dispatchEvent(new Event(type)))

const askedTogether = Effect.gen(function* () {
  const users = yield* Users.ask()
  const stock = yield* Stock.ask()
  const firstUser = Reactive.map(valueOf(users), (loaded) => Option.fromNullishOr(loaded?.[0]?.id))
  const orders = yield* Orders.ask(firstUser)

  return { users, stock, orders }
})

describe("the natural way: a value from one place feeds a query declared in another", () => {
  it.effect(
    "what waits for nothing starts at once, and a dependent query waits only for its input",
    () =>
      Effect.gen(function* () {
        const { built, noted, whats, answer } = yield* opened
        const declared = yield* Effect.provide(askedTogether, built)

        yield* Effect.yieldNow
        expect(yield* whats).toEqual(["users", "stock"])
        expect(yield* readings(declared.orders)).toEqual(["waiting", null, null, false])

        yield* answer("stock", 40)
        expect(yield* valueOf(declared.stock).get).toBe(40)
        expect(yield* whats).toEqual(["users", "stock"])
        expect(yield* statusOf(declared.orders).get).toBe("waiting")

        yield* answer("users", [ada, grace])
        yield* Effect.yieldNow
        expect(yield* whats).toEqual(["users", "stock", "orders 1"])
        expect(yield* readings(declared.orders)).toEqual(["loading", null, null, true])

        yield* answer("orders 1", ["tea", "ink"])
        expect(yield* readings(declared.orders)).toEqual(["loaded", ["tea", "ink"], null, false])
        expect(
          (yield* Ref.get(noted))
            .filter((seen) => seen.kind === "command")
            .map((seen) => seen.name),
        ).toEqual([
          "test/Users/requested",
          "test/Stock/requested",
          "test/Stock/loaded",
          "test/Users/loaded",
          "test/Orders/requested",
          "test/Orders/loaded",
        ])
      }),
  )

  it.effect("a patch changes what a query holds at once, before the server is asked", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const stock = yield* Effect.provide(Stock.ask(), built)
      const restocked = Effect.provide(
        Stock.patch(undefined, () => 9),
        built,
      )

      yield* Effect.yieldNow
      yield* restocked
      yield* Effect.yieldNow
      expect(yield* readings(stock)).toEqual(["loading", null, null, true])

      yield* answer("stock", 3)
      yield* restocked
      yield* Effect.yieldNow
      expect(yield* readings(stock)).toEqual(["loaded", 9, null, false])
      expect(yield* whats).toEqual(["stock"])
    }),
  )

  it.effect(
    "while another input loads, the last value loaded is still the result, marked waiting",
    () =>
      Effect.gen(function* () {
        const { built, answer } = yield* opened
        const page = yield* SubscriptionRef.make(1)
        const orders = yield* Effect.provide(Orders.ask(Reactive.fromRef(page)), built)

        yield* Effect.yieldNow
        expect(yield* readings(orders)).toEqual(["loading", null, null, true])
        yield* answer("orders 1", ["tea"])
        yield* SubscriptionRef.set(page, 2)
        yield* Effect.yieldNow
        yield* Effect.yieldNow
        expect(yield* readings(orders)).toEqual(["loading", ["tea"], null, true])

        yield* answer("orders 2", ["ink"])
        expect(yield* readings(orders)).toEqual(["loaded", ["ink"], null, false])
      }),
  )

  it.effect("a new input is a new entry in the cache, and going back to one is a cache hit", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const selected = yield* SubscriptionRef.make(1)
      const orders = yield* Effect.provide(Orders.ask(Reactive.fromRef(selected)), built)

      yield* Effect.yieldNow
      yield* answer("orders 1", ["tea"])
      yield* SubscriptionRef.set(selected, 2)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["orders 1", "orders 2"])
      expect(yield* readings(orders)).toEqual(["loading", ["tea"], null, true])

      yield* answer("orders 2", ["ink"])
      expect(yield* valueOf(orders).get).toEqual(["ink"])

      yield* SubscriptionRef.set(selected, 1)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["orders 1", "orders 2"])
      expect(yield* readings(orders)).toEqual(["loaded", ["tea"], null, false])
      expect(yield* Effect.provide(Orders.read(2), built)).toEqual(["ink"])
      expect(yield* Effect.provide(Orders.read(99), built)).toBeNull()
    }),
  )

  it.effect("a plain value is an input too, and two declarations of it share one request", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const first = yield* Effect.provide(Orders.ask(7), built)
      const second = yield* Effect.provide(Orders.ask(7), built)

      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["orders 7"])
      expect(yield* statusOf(first).get).toBe("loading")
      yield* answer("orders 7", ["pen"])
      expect([yield* valueOf(first).get, yield* valueOf(second).get]).toEqual([["pen"], ["pen"]])
    }),
  )

  it.live("a list read a page at a time: the pages so far, whether there is more, and more", () =>
    Effect.gen(function* () {
      const Feed = Effect.fn("Feed")(function* () {
        const feed = yield* Orders.pages({
          first: 1,
          next: (_page, input) => (input < 3 ? Option.some(input + 1) : Option.none()),
        })
        const state = yield* Reactive.zip(feed.loading, feed.failed)

        return {
          items: Reactive.map(feed.pages, (all) => all.flat().join(",")),
          state: Reactive.map(state, ([loading, failed]) => `${loading} ${failed}`),
          more: Reactive.map(feed.more, String),
          onMore: feed.loadMore,
        }
      }, Effect.map(FeedView))
      const found = yield* directory
      const answered = (count: number, exit: (waiting: Asked) => Effect.Effect<boolean>) =>
        Effect.flatMap(
          Effect.repeat(Ref.get(found.asked), {
            until: (all) => all.length === count,
            schedule: Schedule.spaced("5 millis"),
          }),
          (all) => Effect.forEach(all.slice(-1), exit),
        )
      yield* Testing.mount(Feed)
      yield* shows("", "true false", "false")
      yield* Testing.click("button", "More")
      yield* answered(1, (waiting) => Deferred.succeed(waiting.answer, ["a", "b"]))
      yield* shows("a,b", "false false", "true")

      yield* Testing.click("button", "More")
      yield* shows("a,b", "true false", "false")
      yield* answered(2, (waiting) => Deferred.succeed(waiting.answer, ["c"]))
      yield* shows("a,b,c", "false false", "true")

      yield* Testing.click("button", "More")
      yield* answered(3, (waiting) => Deferred.fail(waiting.answer, "down"))
      yield* shows("a,b,c", "false true", "false")
      yield* Testing.click("button", "More")
      expect((yield* Ref.get(found.asked)).map((each) => each.what)).toEqual([
        "orders 1",
        "orders 2",
        "orders 3",
      ])
    }).pipe(
      Effect.provide(
        Orders.live.pipe(
          Layer.provideMerge(Directory.layer),
          Layer.provide(SecureRandom.layerWebCrypto),
        ),
      ),
    ),
  )

  it.live("a list whose next page is one it already has says there is no more", () =>
    Effect.gen(function* () {
      const Feed = Effect.fn("Feed")(function* () {
        const feed = yield* Orders.pages({ first: 1, next: () => Option.some(1) })

        return {
          items: Reactive.map(feed.pages, (all) => all.flat().join(",")),
          state: Reactive.map(feed.loading, String),
          more: Reactive.map(feed.more, String),
          onMore: feed.loadMore,
        }
      }, Effect.map(FeedView))
      const found = yield* directory

      yield* Testing.mount(Feed)
      yield* shows("", "true", "false")

      const asked = yield* Effect.repeat(Ref.get(found.asked), {
        until: (all) => all.length === 1,
        schedule: Schedule.spaced("5 millis"),
      })

      yield* Effect.forEach(asked, (waiting) => Deferred.succeed(waiting.answer, ["a"]))
      yield* shows("a", "false", "false")
      yield* Testing.click("button", "More")
      yield* Effect.sleep("20 millis")
      yield* shows("a", "false", "false")
      expect((yield* Ref.get(found.asked)).map((each) => each.what)).toEqual(["orders 1"])
    }).pipe(
      Effect.provide(
        Orders.live.pipe(
          Layer.provideMerge(Directory.layer),
          Layer.provide(SecureRandom.layerWebCrypto),
        ),
      ),
    ),
  )

  it.live("in components: the parent passes a prop, the child declares its query with it", () =>
    Effect.gen(function* () {
      const OrdersOf = Effect.fn("OrdersOf")(function* ({
        userId,
      }: {
        readonly userId: Reactive.Reactive<number>
      }) {
        const orders = yield* Orders.ask(userId)

        return {
          status: statusOf(orders),
          count: Reactive.map(valueOf(orders), (loaded) => loaded?.length ?? 0),
        }
      }, Effect.map(OrdersView))
      const selected = yield* SubscriptionRef.make(1)
      const Shelf = Effect.fn("Shelf")(function* () {
        return { orders: yield* View.mount(OrdersOf, { userId: Reactive.fromRef(selected) }) }
      }, Effect.map(ShelfView))

      yield* Testing.mount(Shelf)
      yield* Testing.eventually(() =>
        expect(document.querySelector('[aria-label="Orders status"]')?.textContent).toBe("loading"),
      )

      const found = yield* directory
      const asked = yield* Effect.repeat(Ref.get(found.asked), {
        until: (all) => all.length === 1,
        schedule: Schedule.spaced("5 millis"),
      })

      expect(asked.map((each) => each.what)).toEqual(["orders 1"])
      yield* Effect.forEach(asked, (waiting) => Deferred.succeed(waiting.answer, ["tea", "ink"]))
      yield* Testing.eventually(() =>
        expect(document.querySelector('[aria-label="Orders count"]')?.textContent).toBe("2"),
      )
    }).pipe(
      Effect.provide(
        Orders.live.pipe(
          Layer.provideMerge(Directory.layer),
          Layer.provide(SecureRandom.layerWebCrypto),
        ),
      ),
    ),
  )
})

describe("server data in a store", () => {
  it.effect("loads when asked for, once, and is loading, then loaded, as typed states", () =>
    Effect.gen(function* () {
      const { built, noted, users, whats, answer } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)

      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* readings(shown)).toEqual(["loading", null, null, true])
      expect(yield* whats).toEqual(["users"])

      yield* TestClock.adjust("5 seconds")
      yield* answer("users", [ada])

      expect(yield* readings(shown)).toEqual(["loaded", [ada], null, false])
      expect(Object.values(yield* users.select.entries.get)).toEqual([
        {
          status: "loaded",
          value: [ada],
          error: null,
          loadedAt: 5000,
          request: 1,
          input: null,
          traceId: "",
          spanId: "",
          unusedSince: null,
        },
      ])
      expect((yield* Ref.get(noted)).map((seen) => [seen.kind, seen.name])).toEqual([
        ["command", "test/Users/requested"],
        ["data", "test/Users/served"],
        ["command", "test/Users/loaded"],
      ])
    }),
  )

  it.effect("asking again while it loads is not sent twice", () =>
    Effect.gen(function* () {
      const { built, noted, whats } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)

      yield* shown.refetch
      yield* Effect.yieldNow

      expect(yield* whats).toEqual(["users"])
      expect((yield* Ref.get(noted)).map((seen) => seen.name)).toEqual(["test/Users/requested"])
    }),
  )

  it.effect("stays fresh for its stale time, counted from when it loaded", () =>
    Effect.gen(function* () {
      const { built, users, whats, answer } = yield* opened

      yield* TestClock.adjust("5 seconds")
      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      yield* answer("users", [ada])
      yield* TestClock.adjust("1 minute")
      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users"])

      yield* TestClock.adjust("1 second")

      const later = yield* Effect.provide(Users.ask(), built)

      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users"])
      expect(yield* readings(later)).toEqual(["loading", [ada], null, true])
      expect(Object.values(yield* users.select.entries.get).map((held) => held.loadedAt)).toEqual([
        5000,
      ])
      yield* answer("users", [ada, grace])
      expect(yield* valueOf(later).get).toEqual([ada, grace])
    }),
  )

  it.effect("what was invalidated, or failed after it had loaded, is asked for again", () =>
    Effect.gen(function* () {
      const { built, users, whats, answer, refuse } = yield* opened

      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      yield* answer("users", [ada])
      yield* users.commands.invalidated()
      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users"])

      yield* refuse("users", "gone")
      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users", "users"])
    }),
  )

  it.effect(
    "everything a query does is marked as data in the trace, with where its input came from",
    () =>
      Effect.gen(function* () {
        const { built, answer } = yield* opened
        const spans = yield* Layer.build(Spans.layer())
        const buffer = Context.get(spans, Spans.SpanBuffer)

        yield* Effect.provide(Effect.provide(Users.ask(), built), spans)
        yield* Effect.yieldNow
        yield* answer("users", [ada])

        const recorded = buffer.recent().filter((span) => span.name.startsWith("test/Users/"))

        expect(recorded.map((span) => [span.name, span.attributes["spar.kind"]])).toEqual([
          ["test/Users/requested", "data"],
          ["test/Users/loaded", "data"],
        ])
        expect(recorded[0]?.attributes["spar.query.after"]).toBe("")
      }),
  )

  it.effect(
    "data already there is served with a short span that points at the trace that loaded it",
    () =>
      Effect.gen(function* () {
        const { built, noted, answer } = yield* opened
        const spans = yield* Layer.build(Spans.layer())
        const buffer = Context.get(spans, Spans.SpanBuffer)
        const asking = (during: string) =>
          Effect.provide(Effect.withSpan(Effect.provide(Users.ask(), built), during), spans)

        yield* asking("pointing at the link")
        yield* Effect.yieldNow
        yield* answer("users", [ada])
        yield* asking("the click")

        const named = (name: string) => buffer.recent().filter((span) => span.name === name)
        const [preload] = named("pointing at the link")
        const [click] = named("the click")
        const [served] = named("test/Users/served")

        expect(preload?.traceId).not.toBe(click?.traceId)
        expect(served?.traceId).toBe(click?.traceId)
        expect(served?.attributes).toMatchObject({
          "spar.kind": "data",
          "spar.query.served_from": preload?.traceId,
        })
        expect((yield* Ref.get(noted)).findLast((seen) => seen.kind === "data")?.detail).toEqual({
          key: "null",
          from: preload?.traceId,
        })
      }),
  )

  it.effect(
    "the served span links to the span that loaded the data, and to nothing when no span did",
    () =>
      Effect.gen(function* () {
        const { built, answer } = yield* opened
        const inner = yield* Effect.tracer
        const made = MutableRef.make<ReadonlyArray<Tracer.Span>>([])
        const watching = Tracer.make({
          span: (options) => {
            const span = inner.span(options)

            MutableRef.update(made, (all) => [...all, span])

            return span
          },
        })
        const during = <A, E, R>(name: string, effect: Effect.Effect<A, E, R>) =>
          Effect.withTracer(Effect.withSpan(Effect.provide(effect, built), name), watching)
        const linksOf = (name: string) =>
          MutableRef.get(made)
            .findLast((span) => span.name === name)
            ?.links.map((link) => [link.span.traceId, link.span.spanId, link.span.sampled])

        yield* during("first", Users.ask())
        yield* Effect.yieldNow
        yield* answer("users", [ada])
        yield* during("second", Users.ask())

        const first = MutableRef.get(made).find((span) => span.name === "first")

        expect(linksOf("test/Users/served")).toEqual([[first?.traceId, first?.spanId, true]])

        yield* Effect.provide(Orders.ask(5), built)
        yield* Effect.yieldNow
        yield* answer("orders 5", ["tea"])
        yield* during("third", Orders.ask(5))
        expect(linksOf("test/Orders/served")).toEqual([])
      }),
  )

  it.effect("data nobody is using is released, and dropped after a while", () =>
    Effect.gen(function* () {
      const { built, noted, answer } = yield* opened
      const orders = yield* Effect.provide(Effect.service(Orders), built)
      const keys = Effect.map(orders.state.get, (now) => Object.keys(now.entries))
      const said = Effect.map(Ref.get(noted), (all) =>
        all.filter((seen) => seen.kind !== "data").map((seen) => seen.name.split("/").at(-1)),
      )

      yield* Effect.scoped(
        Effect.gen(function* () {
          yield* Effect.provide(Orders.ask(1), built)
          yield* Effect.provide(Orders.ask(1), built)
          yield* Effect.yieldNow
          yield* answer("orders 1", ["tea"])
        }),
      )
      yield* Effect.yieldNow
      expect(yield* keys).toEqual(["1"])
      expect(yield* said).toEqual(["requested", "loaded", "released"])

      yield* TestClock.adjust("5 minutes")
      expect(yield* keys).toEqual([])
      expect(yield* said).toEqual(["requested", "loaded", "released", "dropped"])
    }),
  )

  it.effect("the wait before a drop does not hold on to the trace it was released in", () =>
    Effect.gen(function* () {
      const { built, answer } = yield* opened
      const orders = yield* Effect.provide(Effect.service(Orders), built)
      const spans = yield* Layer.build(Spans.layer())
      const buffer = Context.get(spans, Spans.SpanBuffer)

      yield* Effect.provide(
        Effect.withSpan(
          Effect.scoped(
            Effect.gen(function* () {
              yield* Effect.provide(Orders.ask(4), built)
              yield* Effect.yieldNow
              yield* answer("orders 4", ["tea"])
            }),
          ),
          "the page that was left",
        ),
        spans,
      )
      yield* Effect.yieldNow
      yield* TestClock.adjust("5 minutes")

      const named = (name: string) => buffer.recent().filter((span) => span.name === name)
      const [page] = named("the page that was left")
      const [released] = named("test/Orders/released")

      expect(released?.traceId).toBe(page?.traceId)
      expect(named("test/Orders/dropped")).toEqual([])
      expect(Object.keys((yield* orders.state.get).entries)).toEqual([])
    }),
  )

  it.effect("data that is asked for again before it is dropped is kept", () =>
    Effect.gen(function* () {
      const { built, noted, answer } = yield* opened
      const orders = yield* Effect.provide(Effect.service(Orders), built)
      const selected = yield* SubscriptionRef.make(1)

      yield* Effect.scoped(Effect.provide(Orders.ask(1), built))
      yield* Effect.yieldNow
      yield* answer("orders 1", ["tea"])
      yield* TestClock.adjust("1 minute")
      yield* Effect.provide(Orders.ask(Reactive.fromRef(selected)), built)
      yield* TestClock.adjust("5 minutes")
      expect(Object.keys((yield* orders.state.get).entries)).toEqual(["1"])
      expect(
        (yield* Ref.get(noted)).filter((seen) => seen.name === "test/Orders/held").length,
      ).toBe(1)

      yield* SubscriptionRef.set(selected, 2)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(
        Object.values((yield* orders.state.get).entries).map((entry) => entry.unusedSince === null),
      ).toEqual([false, true])
    }),
  )

  it.effect("over its size, a cache drops what has been unused the longest at once", () =>
    Effect.gen(function* () {
      const { built, answer } = yield* opened
      const few = yield* Effect.provide(Effect.service(Few), built)
      const once = (id: number) =>
        Effect.andThen(
          Effect.scoped(
            Effect.andThen(
              Effect.andThen(Effect.provide(Few.ask(id), built), Effect.yieldNow),
              answer(`orders ${id}`, ["x"]),
            ),
          ),
          Effect.andThen(TestClock.adjust("1 second"), Effect.yieldNow),
        )

      yield* once(1)
      yield* once(2)
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["2"])
      yield* once(3)
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["3"])

      const early = yield* Scope.make()

      yield* Effect.provideService(Effect.provide(Few.ask(7), built), Scope.Scope, early)
      yield* Effect.yieldNow
      yield* answer("orders 7", ["x"])
      yield* once(8)
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["7"])
      yield* once(6)
      yield* TestClock.adjust("1 second")
      yield* Scope.close(early, Exit.void)
      yield* Effect.yieldNow
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["7"])

      yield* Effect.provide(Few.ask(9), built)
      yield* Effect.yieldNow
      yield* answer("orders 9", ["x"])
      yield* once(4)
      expect(Object.keys((yield* few.state.get).entries)).toEqual(["9"])
    }),
  )

  it.effect("an input that is set again to what it already was is not looked at again", () =>
    Effect.gen(function* () {
      const { built, noted, answer } = yield* opened
      const selected = yield* SubscriptionRef.make(1)
      const served = Effect.map(
        Ref.get(noted),
        (all) => all.filter((seen) => seen.name === "test/Orders/served").length,
      )

      yield* Effect.provide(Orders.ask(Reactive.fromRef(selected)), built)
      yield* Effect.yieldNow
      yield* answer("orders 1", ["tea"])
      yield* SubscriptionRef.set(selected, 1)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(yield* served).toBe(0)
    }),
  )

  it.effect("what is asked for again by hand or by invalidation forgets which span loaded it", () =>
    Effect.gen(function* () {
      const { built, users, answer } = yield* opened
      const loadedBy = Effect.map(users.state.get, (now) =>
        Object.values(now.entries).map((entry) => [entry.traceId === "", entry.spanId === ""]),
      )
      const spans = yield* Layer.build(Spans.layer())
      const handle = yield* Effect.provide(
        Effect.withSpan(Effect.provide(Users.ask(), built), "the first ask"),
        spans,
      )

      yield* Effect.yieldNow
      yield* answer("users", [ada])
      expect(yield* loadedBy).toEqual([[false, false]])

      yield* handle.refetch
      yield* Effect.yieldNow
      expect(yield* loadedBy).toEqual([[true, true]])
      yield* answer("users", [ada])

      yield* Effect.provide(
        Effect.withSpan(Effect.provide(Users.ask(), built), "asked again"),
        spans,
      )
      yield* Effect.provide(Users.invalidate, built)
      yield* Effect.yieldNow
      expect(yield* loadedBy).toEqual([[true, true]])
    }),
  )

  it.live(
    "coming back to the tab or back online asks again for what has gone stale, and only that",
    () =>
      Effect.gen(function* () {
        const { built, whats, answer } = yield* opened
        const live = yield* Layer.build(Layer.provide(LiveStock.live, Layer.succeedContext(built)))
        const asked = (count: number) =>
          Effect.repeat(whats, {
            until: (all) => all.length === count,
            schedule: Schedule.spaced("5 millis"),
          })

        yield* Effect.provide(LiveStock.ask(), live)
        yield* Effect.provide(Users.ask(), built)
        yield* asked(2)
        yield* answer("stock", 3)
        yield* answer("users", [ada])
        yield* Effect.sleep("10 millis")

        yield* hidden("hidden")
        yield* Effect.sleep("20 millis")
        expect(yield* whats).toEqual(["stock", "users"])

        yield* hidden("visible")
        expect(yield* asked(3)).toEqual(["stock", "users", "stock"])
        yield* answer("stock", 4)
        yield* Effect.sleep("10 millis")

        yield* connection("offline")
        yield* connection("online")
        expect(yield* asked(4)).toEqual(["stock", "users", "stock", "stock"])
      }),
  )

  it.effect("a query given a schedule tries again by itself before it calls it a failure", () =>
    Effect.gen(function* () {
      const { built, whats, refuse, answer } = yield* opened
      const patient = yield* Layer.build(Layer.provide(Patient.live, Layer.succeedContext(built)))
      const shown = yield* Effect.provide(Patient.ask(), patient)

      yield* Effect.yieldNow
      yield* refuse("stock", "busy")
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock", "stock"])
      expect(yield* statusOf(shown).get).toBe("loading")
      yield* answer("stock", 9)
      expect(yield* readings(shown)).toEqual(["loaded", 9, null, false])
    }),
  )

  it.effect("by default an answer stays fresh for 500 ms: asks 100 ms apart share one call", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened

      yield* Effect.provide(Stock.ask(), built)
      yield* Effect.yieldNow
      yield* answer("stock", 3)
      yield* TestClock.adjust("100 millis")
      yield* Effect.provide(Stock.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock"])
      yield* TestClock.adjust("500 millis")
      yield* Effect.provide(Stock.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock", "stock"])
    }),
  )

  it.effect("with a stale time of 0 it is stale as soon as time has passed", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const live = yield* Layer.build(Layer.provide(LiveStock.live, Layer.succeedContext(built)))

      yield* Effect.provide(LiveStock.ask(), live)
      yield* Effect.yieldNow
      yield* answer("stock", 3)
      yield* Effect.provide(LiveStock.ask(), live)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock"])
      yield* TestClock.adjust("1 milli")
      yield* Effect.provide(LiveStock.ask(), live)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["stock", "stock"])
    }),
  )

  it.effect("a failure is a typed state, and the next need tries again", () =>
    Effect.gen(function* () {
      const { built, whats, refuse, answer } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)

      yield* Effect.yieldNow
      yield* refuse("users", "The directory is down")
      expect(yield* readings(shown)).toEqual(["failed", null, "The directory is down", false])

      yield* Effect.provide(Users.ask(), built)
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users"])
      expect(yield* readings(shown)).toEqual(["loading", null, "The directory is down", true])
      yield* answer("users", [grace])
      expect(yield* readings(shown)).toEqual(["loaded", [grace], null, false])
    }),
  )

  it.effect("an answer to an earlier request, or to nothing that was asked, is ignored", () =>
    Effect.gen(function* () {
      const { built, users } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)
      const [key] = Object.keys((yield* users.state.get).entries)

      yield* users.commands.loaded({ key: key ?? "", request: 0, value: [grace], at: 1 })
      expect(yield* statusOf(shown).get).toBe("loading")
      yield* users.commands.failed({ key: "nothing asked this", request: 1, error: "late" })
      expect(yield* statusOf(shown).get).toBe("loading")
      expect(Object.keys((yield* users.state.get).entries)).toEqual([key])
    }),
  )

  it.effect("invalidating it loads it again at once", () =>
    Effect.gen(function* () {
      const { built, whats, answer } = yield* opened
      const shown = yield* Effect.provide(Users.ask(), built)

      yield* Effect.yieldNow
      yield* answer("users", [ada])
      yield* Effect.provide(Users.invalidate, built)
      yield* Effect.yieldNow
      yield* Effect.yieldNow
      expect(yield* whats).toEqual(["users", "users"])
      expect(yield* readings(shown)).toEqual(["loading", [ada], null, true])

      yield* answer("users", [grace])
      expect(yield* valueOf(shown).get).toEqual([grace])
    }),
  )

  it.effect(
    "invalidating it loads again only what is in use, and the rest when it is asked for",
    () =>
      Effect.gen(function* () {
        const { built, whats, answer } = yield* opened

        yield* Effect.scoped(Effect.provide(Users.ask(), built))
        yield* Effect.yieldNow
        yield* answer("users", [ada])
        yield* Effect.provide(Users.invalidate, built)
        yield* Effect.yieldNow
        expect(yield* whats).toEqual(["users"])

        yield* Effect.provide(Users.ask(), built)
        yield* Effect.yieldNow
        expect(yield* whats).toEqual(["users", "users"])
      }),
  )

  it.live("can sit beside the view that shows it, with no layer of its own at the root", () =>
    Effect.gen(function* () {
      const Shown = Stock.beside(
        Effect.fn("Shown")(function* () {
          const stock = yield* Stock.ask()

          return {
            status: statusOf(stock),
            count: Reactive.map(valueOf(stock), (loaded) => loaded ?? 0),
          }
        }, Effect.map(OrdersView)),
      )

      yield* Testing.mount(Shown)

      const found = yield* directory
      const asked = yield* Effect.repeat(Ref.get(found.asked), {
        until: (all) => all.length === 1,
        schedule: Schedule.spaced("5 millis"),
      })

      yield* Effect.forEach(asked, (waiting) => Deferred.succeed(waiting.answer, 12))
      yield* Testing.eventually(() =>
        expect(document.querySelector('[aria-label="Orders count"]')?.textContent).toBe("12"),
      )
    }).pipe(Effect.provide(Directory.layer)),
  )

  it("its result is Effect's AsyncResult: nothing asked, loading, loaded, failed, each while waiting", () => {
    expect(
      [
        resultOf(undefined, null),
        resultOf(heldEntry("loading", null, null), null),
        resultOf(heldEntry("loading", null, null), "kept"),
        resultOf(heldEntry("loaded", "tea", null), null),
        resultOf(heldEntry("failed", null, "busy"), null),
        resultOf(heldEntry("failed", "tea", "busy"), null),
      ].map((result) => [statusIn(result), valueIn(result), errorIn(result)]),
    ).toEqual([
      ["waiting", null, null],
      ["loading", null, null],
      ["loading", "kept", null],
      ["loaded", "tea", null],
      ["failed", null, "busy"],
      ["failed", "tea", "busy"],
    ])

    const loaded = resultOf(heldEntry("loaded", "tea", null), null)
    const neverLoaded = resultOf({ ...heldEntry("loading", null, null), loadedAt: null }, "kept")

    expect([
      AsyncResult.isSuccess(loaded) ? loaded.timestamp : "no success",
      AsyncResult.isSuccess(neverLoaded) ? neverLoaded.timestamp : "no success",
    ]).toEqual([1, 0])
  })
})

class Plain extends Query.Tag<Plain>()("test/Plain", {
  input: Schema.Int,
  success: Schema.String,
  failure: Schema.String,
  load: (n: number) => Effect.succeed(String(n)),
}) {}

const malformed: ReadonlyArray<readonly [string, Schema.Json]> = [
  ["requested", { key: "1" }],
  ["loaded", { key: "1", request: 1, value: 7, at: 1 }],
  ["failed", { key: "1", request: 1 }],
  ["patched", { key: "1" }],
  ["released", { key: "1" }],
  ["held", {}],
  ["dropped", { key: "1" }],
  ["streamed", { entries: { 1: { status: "bogus" } } }],
  ["loadedAhead", {}],
  ["taken", {}],
]

describe("a query's commands, replayed from a log or the devtools", () => {
  it.effect("refuse a payload their Schema does not accept, and change nothing", () =>
    Effect.gen(function* () {
      const inspected = yield* Ref.make<ReadonlyArray<Store.Inspected>>([])
      const inspector = {
        keepStates: 0,
        register: (store: Store.Inspected) => Ref.update(inspected, (all) => [...all, store]),
      }

      yield* Effect.gen(function* () {
        const [store] = yield* Ref.get(inspected)
        const refused = yield* Effect.forEach(malformed, ([action, payload]) =>
          Effect.map(
            Effect.flip(Option.getOrThrow(Option.fromNullishOr(store)).run(action, payload)),
            (error) => [action, error._tag],
          ),
        )

        expect(refused).toEqual(malformed.map(([action]) => [action, "SchemaError"]))
        expect(yield* Option.getOrThrow(Option.fromNullishOr(store)).encoded).toEqual({
          entries: {},
        })
      }).pipe(
        Effect.provide(Layer.provideMerge(Plain.live, State.layer)),
        Effect.provideService(Store.Inspector, inspector),
      )
    }),
  )
})
```

## apps/sidebar/src/Deep.ts

A page five segments deep: each segment asks for its own data, and the author's query takes its input from the report's answer.

```ts
import { Effect, Layer, Schema } from "effect"
import { Query, Router } from "spar"
import { RecordQuery } from "./AgentPage.tsx"
import { Found, ServerUnreachable } from "./api.ts"
import { Server } from "./server/Server.ts"

const lookup = (kind: string) => (id: string) =>
  Effect.flatMap(Effect.service(Server), (server) => server.lookup(kind, id))

const query = {
  input: Schema.String,
  success: Found,
  failure: ServerUnreachable,
  staleAfter: "30 seconds",
} as const

export class OrgQuery extends Query.Tag<OrgQuery>()("sidebar/Org", {
  ...query,
  load: lookup("org"),
}) {}

export class TeamQuery extends Query.Tag<TeamQuery>()("sidebar/Team", {
  ...query,
  load: lookup("team"),
}) {}

export class MemberQuery extends Query.Tag<MemberQuery>()("sidebar/Member", {
  ...query,
  load: lookup("member"),
}) {}

export class ReportsQuery extends Query.Tag<ReportsQuery>()("sidebar/Reports", {
  ...query,
  load: lookup("reports"),
}) {}

export class ReportQuery extends Query.Tag<ReportQuery>()("sidebar/Report", {
  ...query,
  load: lookup("report"),
}) {}

export class AuthorQuery extends Query.Tag<AuthorQuery>()("sidebar/Author", {
  ...query,
  load: lookup("author"),
}) {}

export const Org = Schema.Struct({ org: Schema.String })

export const Team = Schema.Struct({ ...Org.fields, team: Schema.String })

export const Member = Schema.Struct({ ...Team.fields, member: Schema.String })

export const Report = Schema.Struct({ ...Member.fields, report: Schema.String })

export const orgRoute = Router.route("/org/:org/*", Org)

export const teamRoute = Router.under(orgRoute, "/team/:team/*", Team)

export const memberRoute = Router.under(teamRoute, "/member/:member/*", Member)

export const reportsRoute = Router.under(memberRoute, "/reports/*", Member)

export const reportRoute = Router.under(reportsRoute, "/:report", Report)

export const deepQueries = Layer.mergeAll(
  RecordQuery.live,
  OrgQuery.live,
  TeamQuery.live,
  MemberQuery.live,
  ReportsQuery.live,
  ReportQuery.live,
  AuthorQuery.live,
)

export const deepExample = {
  org: "acme",
  team: "core",
  member: "ada",
  report: "q3",
} as const
```

## apps/sidebar/src/DeepPage.tsx

Its components: each segment yields two small Effects of its own, children written as JSX.

```tsx
import { Effect, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Reactive, Router, View } from "spar"
import type { Query } from "spar"
import type { Found, ServerUnreachable } from "./api.ts"
import {
  AuthorQuery,
  MemberQuery,
  OrgQuery,
  ReportQuery,
  ReportsQuery,
  TeamQuery,
  memberRoute,
  reportRoute,
  reportsRoute,
  teamRoute,
} from "./Deep.ts"
import type { Member, Org, Report, Team } from "./Deep.ts"
import { DeepMissingView, SegmentView } from "./DeepView.tsx"

type Answer = AsyncResult.AsyncResult<Found, ServerUnreachable>

const foundIn = (result: Answer): Found | null => Option.getOrNull(AsyncResult.value(result))

const labelOf = (result: Answer): string => foundIn(result)?.label ?? ""

const statusOf = (result: Answer): string =>
  result.waiting
    ? "loading"
    : AsyncResult.match(result, {
        onInitial: () => "waiting",
        onFailure: () => "failed",
        onSuccess: () => "loaded",
      })

type At<Of> = { readonly params: Reactive.Reactive<Of> }

type Asked<R> = {
  readonly ask: (
    input: Query.Input<string>,
  ) => Effect.Effect<Query.Handle<Found, ServerUnreachable>, never, R>
}

const segment = <Params, R>(
  kind: string,
  query: Asked<R>,
  params: Reactive.Reactive<Params>,
  pick: (params: Params) => string,
) =>
  Effect.map(query.ask(Reactive.map(params, pick)), (handle) => ({
    kind,
    label: Reactive.map(handle.result, labelOf),
    status: Reactive.map(handle.result, statusOf),
  }))

const inner = <Params, Path extends string, R>(
  route: Router.Route<Params, Path>,
  page: View.Built<{ readonly params: Reactive.Reactive<Params> }, never, R>,
) =>
  Effect.map(
    Router.outlet({ routes: [Router.live(route, page)], otherwise: DeepMissingView }),
    (shown) => ({ inner: shown }),
  )

const ReportPage = Effect.fn("ReportPage")(
  function* ({ params }: At<typeof Report.Type>) {
    const report = yield* ReportQuery.ask(Reactive.map(params, (now) => now.report))
    const author = yield* AuthorQuery.ask(
      Reactive.map(report.result, (result) => Option.fromNullishOr(foundIn(result)?.authorId)),
    )

    return { report: report.result, author: author.result }
  },
  Effect.map(
    View.of((props) => (
      <section class="segment" aria-label="Report">
        <h1>
          <output aria-label="Report name">{labelOf(props.report)}</output>
        </h1>
        <p>
          <output aria-label="Report status">{statusOf(props.report)}</output>
        </p>
        <p>
          Written by <output aria-label="Author name">{labelOf(props.author)}</output>{" "}
          <output aria-label="Author status">{statusOf(props.author)}</output>
        </p>
      </section>
    )),
  ),
)

const Reports = Effect.fn("Reports")(function* ({ params }: At<typeof Member.Type>) {
  return {
    ...(yield* segment("Reports", ReportsQuery, params, (now) => now.member)),
    ...(yield* inner(reportRoute, ReportPage)),
  }
}, Effect.map(SegmentView))

const MemberSegment = Effect.fn("MemberSegment")(function* ({ params }: At<typeof Member.Type>) {
  return {
    ...(yield* segment("Member", MemberQuery, params, (now) => now.member)),
    ...(yield* inner(reportsRoute, Reports)),
  }
}, Effect.map(SegmentView))

const TeamSegment = Effect.fn("TeamSegment")(function* ({ params }: At<typeof Team.Type>) {
  return {
    ...(yield* segment("Team", TeamQuery, params, (now) => now.team)),
    ...(yield* inner(memberRoute, MemberSegment)),
  }
}, Effect.map(SegmentView))

export const OrgSegment = Effect.fn("OrgSegment")(function* ({ params }: At<typeof Org.Type>) {
  return {
    ...(yield* segment("Organisation", OrgQuery, params, (now) => now.org)),
    ...(yield* inner(teamRoute, TeamSegment)),
  }
}, Effect.map(SegmentView))
```

## apps/sidebar/src/AgentPage.tsx

A page: route params in, a failure recovered, a loading view, a child that calls the backend, and the notes unit, both written as JSX tags.

```tsx
import { Cause, Effect, Option, Schedule, Schema, pipe } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Query, Reactive, Router, View } from "spar"
import { BoardStore } from "./BoardStore.ts"
import type { Agent, Board } from "./domain.ts"
import { Notes } from "./Notes.tsx"
import { home } from "./routes.ts"
import { Started } from "./api.ts"
import { NoRecord, Server, ServerUnreachable } from "./server/Server.ts"
import { AgentLoadingView, AgentMissingView } from "./SidebarView.tsx"

class AgentNotFound extends Schema.TaggedError<AgentNotFound, { readonly brand: unique symbol }>()(
  "AgentNotFound",
  { id: Schema.String },
) {
  override get message() {
    return `There is no agent called ${this.id}. It may have been removed.`
  }
}

export class RecordQuery extends Query.Tag<RecordQuery>()("sidebar/Record", {
  input: Schema.String,
  success: Started,
  failure: Schema.Union([NoRecord, ServerUnreachable]),
  load: (name: string) => Effect.flatMap(Effect.service(Server), (server) => server.describe(name)),
  retry: Schedule.upTo(Schedule.spaced("150 millis"), { times: 4 }),
}) {}

const recordText = (
  name: string,
  record: AsyncResult.AsyncResult<Started, NoRecord | ServerUnreachable>,
): string =>
  AsyncResult.match(record, {
    onInitial: () => `Asking the server about ${name}.`,
    onFailure: ({ cause }) =>
      Option.match(Cause.findErrorOption(cause), {
        onNone: () => `Asking the server about ${name}.`,
        onSome: (problem) => problem.message,
      }),
    onSuccess: ({ value }) => `The server started this agent as ${value.key}.`,
  })

const ServerRecord = Effect.fn("ServerRecord")(
  function* ({ name }: { readonly name: string }) {
    const record: Query.Handle<Started, NoRecord | ServerUnreachable> = yield* RecordQuery.ask(name)

    return { name, record: record.result }
  },
  Effect.map(
    View.of((props) => <p aria-label="Server record">{recordText(props.name, props.record)}</p>),
  ),
)

const projectOf = (board: Board, agent: Agent): string =>
  Option.match(Option.fromNullishOr(board.spaces.find((space) => space.id === agent.spaceId)), {
    onNone: () => "No project",
    onSome: (space) => space.name,
  })

const tagsText = ({ tags }: Agent): string => (tags.length === 0 ? "None" : tags.join(", "))

const agentNamed = Effect.fnUntraced(function* (id: string) {
  const store = yield* BoardStore
  const board = yield* store.select.board.get
  const found = board.agents.find((agent) => agent.id === id)

  yield* Effect.annotateCurrentSpan("agent.id", id)
  if (found === undefined) return yield* new AgentNotFound({ id })

  const current = (now: Board): Agent =>
    Option.getOrElse(
      Option.fromNullishOr(now.agents.find((other) => other.id === found.id)),
      () => found,
    )
  const agent = Reactive.map(store.select.board, current)

  return {
    agentName: found.name,
    agent,
    project: Reactive.map(store.select.board, (now) => projectOf(now, current(now))),
    onPin: store.commands.pinToggled({ id: found.id }),
  }
})

export const AgentPage = pipe(
  Effect.fn("AgentPage")(
    function* ({ id }: { readonly id: string }) {
      const router = yield* Router.Router

      return { home: router.link(home, {}), ...(yield* agentNamed(id)) }
    },
    Effect.map(
      View.of((props) => (
        <section>
          <p>
            <a
              href={props.home.href}
              onClick={props.home.onClick}
              onPointerenter={props.home.onIntent}
              onFocus={props.home.onIntent}
            >
              All agents
            </a>
          </p>
          <h1>{props.agent.name}</h1>
          <dl>
            <dt>Status</dt>
            <dd>{props.agent.status}</dd>
            <dt>Project</dt>
            <dd>{props.project}</dd>
            <dt>Tags</dt>
            <dd>{tagsText(props.agent)}</dd>
          </dl>
          <ServerRecord name={props.agentName} />
          <Notes id="agent-note" title="Notes on this agent" />
          <button type="button" class="spar-button spar-quiet" onClick={props.onPin}>
            {props.agent.pinned ? "Unpin" : "Pin to the top"}
          </button>
        </section>
      )),
    ),
  ),
  View.recover(AgentNotFound, AgentMissingView),
  View.pending(AgentLoadingView),
)
```

## apps/sidebar/src/Shell.tsx

The shell: the router's outlet and the second place the notes unit is mounted, every child a JSX tag.

```tsx
import { Effect } from "effect"
import { Handle, Router, View } from "spar"
import { Toast } from "@spar/ui"
import { AgentPage } from "./AgentPage.tsx"
import { deepExample, orgRoute, reportRoute } from "./Deep.ts"
import { DeepLoadingView } from "./DeepLoadingView.tsx"
import { Notes } from "./Notes.tsx"
import { People } from "./PeoplePanel.tsx"
import { ResetCounter } from "./ResetCounter.tsx"
import { agentRoute, home } from "./routes.ts"
import { Sidebar } from "./Sidebar.tsx"
import { EmptyPageView, MissingPageView } from "./SidebarView.tsx"

const pages = Router.outlet({
  routes: [
    Router.on(home, EmptyPageView),
    Router.on(agentRoute, AgentPage),
    Router.live(
      orgRoute,
      View.split(DeepLoadingView, () =>
        import("./DeepPage.tsx").then((module) => module.OrgSegment),
      ),
    ),
  ],
  otherwise: MissingPageView,
})

export const Shell = Effect.fn("Shell")(
  function* () {
    const main = yield* Handle.make
    const router = yield* Router.Router

    yield* Effect.forkScoped(Router.focusOnChange(main))

    return { main, deep: router.link(reportRoute, deepExample), page: yield* pages }
  },
  Effect.map((props) => (
    <div class="shell">
      <header class="topbar">
        <strong class="brand">Spar showcase</strong>
        <a
          href={props.deep.href}
          onClick={props.deep.onClick}
          onPointerenter={props.deep.onIntent}
          onFocus={props.deep.onIntent}
        >
          Open a page five segments deep
        </a>
      </header>
      <Sidebar />
      <main ref={props.main} tabIndex={-1}>
        <div class="page">{props.page}</div>
        <div class="features">
          <Notes id="scratch-note" title="Scratchpad" />
          <ResetCounter />
          <People />
        </div>
      </main>
      <Toast.Viewport />
    </div>
  )),
)
```

## apps/sidebar/src/main.ts

The entry point: the layers, `Backend.layer`, telemetry, and `App.mount`.

```ts
import "@spar/ui/styles.css"
import "./app.css"
import { Effect, Layer, Option } from "effect"
import { SecureRandom } from "effect/crypto"
import { Otlp } from "effect/observability"
import { KeyValueStore } from "effect/persistence"
import { App, Backend, Outbox, Router, Tabs } from "spar"
import { Toast } from "@spar/ui"
import { BoardStoreLive } from "./BoardStore.ts"
import { deepQueries } from "./Deep.ts"
import { Server } from "./server/Server.ts"
import { Shell } from "./Shell.tsx"

const telemetry = Otlp.layerJson({
  baseUrl: `${location.origin}/otlp`,
  resource: { serviceName: "spar-sidebar" },
  tracerExportInterval: "1 second",
}).pipe(Layer.provide(Backend.layerTelemetry))

const server = Option.match(
  Option.fromNullishOr(
    document.querySelector('meta[name="sidebar-backend"]')?.getAttribute("content"),
  ),
  {
    onNone: () => Server.layer,
    onSome: (path) =>
      Layer.provide(Server.layerRemote(new URL(path, location.origin).href), Backend.layer),
  },
)

const layer = Layer.merge(BoardStoreLive, deepQueries).pipe(
  Layer.provideMerge(
    Layer.mergeAll(server, Outbox.Outbox.layer, Router.Router.layerBrowser, Toast.Toasts.layer),
  ),
  Layer.provide(Outbox.layerBrowser),
  Layer.provide(Tabs.layerBrowser),
  Layer.provide(SecureRandom.layerWebCrypto),
  Layer.provide(KeyValueStore.layerStorage(() => localStorage)),
)

const program = Effect.gen(function* () {
  const target = yield* Effect.fromNullishOr(document.getElementById("root"))

  return yield* App.mount(Shell, { target, layer })
})

Effect.runFork(Effect.provide(program, telemetry))
```

## apps/sidebar/vite.config.ts

The build: the Spar check and the devtools plugin pointed at the backend.

```ts
import { sparDevtools } from "spar/devtools/vite"
import { sparJsx } from "spar/transform/vite"
import { defineConfig } from "vite"

const backend = process.env["SIDEBAR_BACKEND"]

const backends = backend === undefined ? [] : [backend]

const servedByBackend = {
  name: "sidebar-backend",
  apply: "serve",
  transformIndexHtml: () =>
    backends.map(() => ({
      tag: "meta",
      attrs: { name: "sidebar-backend", content: "/rpc" },
      injectTo: "head",
    })),
} as const

export default defineConfig({
  plugins: [sparJsx, sparDevtools({ backends }), servedByBackend],
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  server: {
    host: "127.0.0.1",
    port: 4181,
    proxy: Object.fromEntries(backends.map((target) => ["/rpc", target])),
  },
})
```

## apps/sidebar/test/trace.test.ts

A test that one click is one trace through the page and the backend.

```ts
import { describe, expect, it } from "@effect/vitest"
import { fireEvent, screen } from "@testing-library/dom"
import { Context, Effect, Layer, Schedule, Schema } from "effect"
import { SecureRandom } from "effect/crypto"
import { FetchHttpClient } from "effect/http"
import { KeyValueStore } from "effect/persistence"
import { App, Outbox, Router } from "spar"
import * as Spans from "spar/devtools/spans"
import * as Testing from "spar/testing"
import { Toast } from "@spar/ui"
import { BoardStoreLive } from "../src/BoardStore.ts"
import { deepQueries } from "../src/Deep.ts"
import { Server } from "../src/server/Server.ts"
import { Shell } from "../src/Shell.tsx"

const addressOf = (input: URL | RequestInfo): string => {
  if (typeof input === "string") return input

  return input instanceof URL ? input.href : input.url
}

const outOfThePage: typeof globalThis.fetch = Object.assign(
  (input: URL | RequestInfo, init?: RequestInit) =>
    Bun.fetch(addressOf(input), {
      method: init?.method ?? "GET",
      headers: Object.fromEntries(new Headers(init?.headers ?? {}).entries()),
      body: init?.body ?? null,
    }),
  { preconnect: Bun.fetch.preconnect },
)

const freePort = Effect.sync(() => {
  const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response(null) })
  const port = probe.port

  void probe.stop(true)

  return port
})

const spansOf = (origin: string, traceId: string) =>
  Effect.promise(() =>
    outOfThePage(`${origin}/spans/${traceId}`).then((answer) => answer.json()),
  ).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Spans.Recorded))),
    Effect.orElseSucceed((): ReadonlyArray<Spans.Recorded> => []),
  )

const backend = Effect.gen(function* () {
  const port = yield* freePort
  const origin = `http://127.0.0.1:${port}`

  yield* Effect.acquireRelease(
    Effect.sync(() =>
      Bun.spawn(["bun", "scripts/backend.ts"], {
        env: { ...Bun.env, PORT: String(port) },
        stdout: "ignore",
        stderr: "inherit",
      }),
    ),
    (running) => Effect.sync(() => running.kill()),
  )
  yield* Effect.retry(
    Effect.tryPromise(() => outOfThePage(`${origin}/spans/none`)),
    Schedule.spaced("50 millis"),
  )

  return origin
})

const app = (origin: string) =>
  Layer.merge(BoardStoreLive, deepQueries).pipe(
    Layer.provideMerge(
      Layer.mergeAll(
        Layer.provide(Server.layerRemote(`${origin}/rpc`), FetchHttpClient.layer),
        Layer.succeed(FetchHttpClient.Fetch, outOfThePage),
        Outbox.Outbox.layer,
        Router.Router.layerMemory("/"),
        Toast.Toasts.layer,
      ),
    ),
    Layer.provide(SecureRandom.layerWebCrypto),
    Layer.provide(KeyValueStore.layerMemory),
  )

const opened = (agent: string) =>
  Effect.sync(() => fireEvent.click(screen.getByText(agent).closest("a") ?? document.body))

const named = (spans: ReadonlyArray<Spans.Recorded>, name: string) =>
  spans.filter((span) => span.name === name)

describe("one trace from a click to the server and back", () => {
  it.live("starting an agent is one connected trace across the browser and the backend", () =>
    Effect.gen(function* () {
      const origin = yield* backend
      const browser = yield* Layer.build(Spans.layer())
      const target = yield* Effect.acquireRelease(
        Effect.sync(() => document.body.appendChild(document.createElement("div"))),
        (node) => Effect.sync(() => node.remove()),
      )

      yield* Effect.forkScoped(App.mount(Shell, { target, layer: app(origin) }), {
        startImmediately: true,
      }).pipe(Effect.provide(browser))
      yield* Testing.click("button", "Start an agent")

      const dialog = yield* Testing.find("dialog")

      yield* Effect.sync(() => {
        fireEvent.input(screen.getByRole("textbox", { name: "What should it work on?" }), {
          target: { value: "Trace me" },
        })
        fireEvent.submit(dialog.querySelector("form") ?? dialog)
      })

      const inBrowser = Context.get(browser, Spans.SpanBuffer)
      const submit = yield* Effect.repeat(
        Effect.sync(() => named(inBrowser.recent(), "on submit")),
        { until: (found) => found.length > 0, schedule: Schedule.spaced("10 millis") },
      )
      const traceId = submit[0]?.traceId ?? ""
      const onServer = yield* Effect.repeat(spansOf(origin, traceId), {
        until: (spans) =>
          named(spans, "Agents.start").filter((span) => span.endedAt !== null).length >= 2,
        schedule: Schedule.spaced("50 millis"),
      })
      const mine = inBrowser.ofTrace(traceId)
      const browserIds = new Set(mine.map((span) => span.spanId))
      const serverIds = new Set(onServer.map((span) => span.spanId))
      const arriving = onServer.filter((span) => !serverIds.has(span.parentSpanId ?? ""))

      expect(named(mine, "sidebar/BoardStore/started")).toHaveLength(1)
      expect(named(mine, "Outbox.deliver")).toHaveLength(1)
      expect(named(onServer, "Agents.start").map((span) => span.attributes["agent.name"])).toEqual([
        "Trace me",
        "Trace me",
      ])
      expect(named(onServer, "Agents.start").map((span) => span.failed)).toEqual([true, false])
      expect(arriving.length).toBeGreaterThanOrEqual(2)
      expect(arriving.every((span) => browserIds.has(span.parentSpanId ?? ""))).toBe(true)
      expect(onServer.every((span) => span.traceId === traceId)).toBe(true)

      yield* opened("Inbox triage")
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Server record").textContent).toBe(
          "The server has no record of Inbox triage yet.",
        ),
      )
      yield* opened("Trace me")
      yield* Testing.eventually(() =>
        expect(screen.getByLabelText("Server record").textContent).toMatch(
          /^The server started this agent as [0-9a-f-]{36}\.$/,
        ),
      )

      const page = named(inBrowser.recent(), "ServerRecord").at(-1)
      const click = named(inBrowser.recent(), "on click").at(-1)
      const asked = yield* spansOf(origin, click?.traceId ?? "")

      expect(page?.traceId).toBe(click?.traceId)

      expect(named(asked, "Agents.describe").map((span) => span.failed)).toEqual([false])
    }),
  )
})
```

## packages/spar/test/unit.test.ts

Tests of a store beside its view: no layer at the root, one state for each place.

```ts
import { Store, View } from "spar"
import { describe, expect, it } from "@effect/vitest"
import { Effect, Ref, Schema } from "effect"
import * as Trees from "../src/internal/uiTrees.ts"
import * as Testing from "spar/testing"
import { PairView, TallyView } from "./units.tsx"

class TallyStore extends Store.Tag<TallyStore>()("test/Tally", {
  state: Schema.Finite,
  initialState: 0,
  actions: {
    added: Store.action(Schema.Finite, (count: number, by) => count + by),
  },
  selectors: {
    count: Store.selector(Schema.Finite, (count: number) => count),
  },
}) {}

const Tally = TallyStore.with(
  Effect.fn("TallyCounter")(function* ({ label }: { readonly label: string }) {
    const store = yield* TallyStore

    return { label, count: store.select.count, onAdd: store.commands.added(1) }
  }, Effect.map(TallyView)),
)

const Lone = TallyStore.with(
  Effect.fn("Lone")(function* () {
    const store = yield* TallyStore

    return { label: "plums", count: store.select.count, onAdd: store.commands.added(1) }
  }, Effect.map(TallyView)),
)

const Pair = Effect.fn("Pair")(function* () {
  return {
    first: yield* View.mount(Tally, { label: "apples" }),
    second: yield* View.mount(Tally, { label: "pears" }),
  }
}, Effect.map(PairView))

const registering = (seen: Ref.Ref<ReadonlyArray<string>>) => ({
  keepStates: 0,
  register: (store: Store.Inspected) => Ref.update(seen, (keys) => [...keys, store.key]),
})

describe("a store declared beside its view", () => {
  it.live("needs no layer at the root, and each place it is used has its own state", () =>
    Effect.gen(function* () {
      const seen = yield* Ref.make<ReadonlyArray<string>>([])
      const tree = Trees.makeTree()

      yield* Testing.mount(Pair).pipe(
        Effect.provideService(Store.Inspector, registering(seen)),
        Effect.provideService(Trees.Tree, tree),
      )
      yield* Testing.click("button", "Add to pears")
      yield* Testing.click("button", "Add to pears")
      yield* Testing.click("button", "Add to apples")

      expect((yield* Testing.find("status", "pears count")).textContent).toBe("2")
      expect((yield* Testing.find("status", "apples count")).textContent).toBe("1")
      expect(yield* Ref.get(seen)).toEqual([
        "test/Tally @ Pair / TallyCounter",
        "test/Tally @ Pair / TallyCounter#2",
      ])
    }),
  )

  it.live("gives its place back when it is unmounted", () =>
    Effect.gen(function* () {
      const tree = Trees.makeTree()

      yield* Effect.scoped(Testing.mount(Pair).pipe(Effect.provideService(Trees.Tree, tree)))

      expect([...tree.taken]).toEqual([])
    }),
  )

  it.live("is named by its own view when it is the whole page", () =>
    Effect.gen(function* () {
      const seen = yield* Ref.make<ReadonlyArray<string>>([])

      yield* Testing.mount(Lone).pipe(Effect.provideService(Store.Inspector, registering(seen)))
      yield* Testing.click("button", "Add to plums")

      expect((yield* Testing.find("status", "plums count")).textContent).toBe("1")
      expect(yield* Ref.get(seen)).toEqual(["test/Tally @ Lone"])
    }),
  )
})
```
