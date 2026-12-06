# API

Everything is imported from `spar` unless a line says otherwise. Each section names a file in this
repo where the API is used and type-checked.

## Which layer each is in

| Layer                       | Sections                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| Render core (`spar/render`) | Component, View, Markup, Reactive, Events, Handle, Overlay, Renderer, Timeline                      |
| Spar (`spar`), on the core  | Props, UiState, Store, State, Query, Form, Outbox, Tabs, Backend, Router, App, Server, the devtools |

`spar` also gives everything in the core.

## Component

A component is a function that returns an Effect of its view. `Effect.fn("Name")` makes and names it:
the generator yields whatever it needs and returns the props for the view, and the pure view comes
last, in `Effect.map`. The view gets what the generator returned and nothing else, so a prop from
the parent that it draws is returned too. Both run once, on mount.

<<< packages/spar/test/components.tsx#hovering

<<< packages/spar/test/components.tsx#Avatar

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

### A view with plain props

A view is a function with a component's name that gives JSX. Its props have plain types, and as a tag
each may be given plain or reactive: `<CountView count={count} />`. The view runs once. The build reads
what each expression in its JSX reads, so only that text or attribute changes when a value does.

`View.of` is only for handing a view to `Effect.map`.

<<< packages/spar/test/plainViews.test.tsx#BareView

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

### Services and layers

<<< packages/spar/test/effectComponents.test.tsx#Counter

It is written as a tag like any other, `<Counter label="apples" />`, and runs with the services of
the Effect whose view it is written in, so `Effect.provide` on that Effect gives them to its
children too. With nothing to build, use `Effect.sync(() => <jsx />)`: JSX given to `Effect.succeed`
is made before the Effect runs, and the build refuses it. One that can still fail is refused as a tag by its type. The services it needs are
checked by the build, as above.

A layer given with `Effect.provide` closes when the component has been built. Use
`View.provide(layer)(Component)`, which keeps it open for as long as the component is mounted.

### A component that draws itself

A folder tree: each row lists a row for each folder inside it. Write the component's type out
(`View.Mountable<Props>`), because TypeScript cannot work out a type that refers to itself. Each
row has its own UI state, kept under its key, so closing a folder and opening it again starts its
children closed.

<<< packages/spar/test/folderTree.tsx#FolderRow

The Schema of a tree refers to itself too: `Schema.suspend` and a written-out type.

<<< packages/spar/test/folderTree.tsx#Folder

## The render core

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

<<< packages/spar/test/ownStore.test.tsx#Tallies

## View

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

<<< apps/sidebar/src/AgentPage.tsx#AgentPage

## Props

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

<<< packages/spar/test/inspectEffect.test.tsx#Typed

For a type of your own, `Schema.declare(guard)` is a prop kind like any other. The inspector and
the MCP tools show each prop as plain JSON where its Schema can encode it.

## Markup

`Markup.trusted(html)` marks a string of HTML as safe to put on the page, and the `markup` attribute
puts it in an element: `<article markup={body} />`, where `body` is a `Markup` or a reactive one.
A view declares such a prop as `Markup.Markup`, or `Props.Reactive(Markup.Markup)`. The element
has no other children. It is drawn the same on the server, and hydrating keeps the nodes the
server sent. Use it for HTML you made yourself, such as rendered markdown; never for text a user
typed.

## Part

A part is what one element needs to take part in a behaviour: attributes, a ref and handlers, never
looks. `Part.make({ ... })` makes one, in an Effect that a component yields, and an element takes it
with `use`:

<<< packages/spar/test/parts.test.tsx#menu

`<button use={menu.trigger} class="mine" onClick={mine}>`, or several, `use={[tip.trigger, menu.trigger]}`.
They are joined, on the page and the server:

- every handler runs, in order, the element's own last, and every ref attaches;
- `aria-describedby`, `aria-labelledby`, `aria-controls` and the like hold what all of them say;
- any other attribute is the element's own if it sets it, and the parts' if not. Two parts that set one
  differently die (`SPAR_PARTS_DISAGREE`).

`Part.host(tag, run)` is for a library that draws into an element of its own: a canvas, a map, an editor. It
is yielded in a component and gives a part that only that element takes:

<<< apps/stories/src/HostStories.tsx#painting

<<< apps/stories/src/HostStories.tsx#HostStory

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

## Reactive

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

<<< apps/demo/src/todos/Todos.tsx#Todos

## UiState

`UiState.make(name, schema, initial)` in a component's Effect; `UiState.set(state, value)` and
`UiState.update(state, f)` as event handlers. A `UiState` is also a `Reactive`.

Every piece is kept in one tree, under its component's place: the names of the views from the root
down, with a row's key in brackets (`Board / Note[a]`), and a number when two share a place
(`Panel#2`). It is there while the component is mounted and gone when it leaves. The tree is
the same one state that stores live in, so the devtools and agents read, set and rewind UI state
through it. Give an app or a test its own with `State.layer`; a server render always has its own.
A handler that flips one is `onClick={UiState.update(open, (shown) => !shown)}`.

## Held

State that is a component's own, or its app's. `Held.make(name, schema, initial, given)` in a
component's Effect:

<<< packages/spar/test/held.test.tsx#Counter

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

## Store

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

### Work that takes time

Work that takes time is a task of the store: `Store.task(payload, { result, run, finish, mode,
refuses })` in the store's `tasks`. `run` is the Effect, `finish` changes the state once with what
it returned, `mode` (`"switch"`, `"queue"`, `"concurrent"`) says what a second start does, and
`refuses` names the commands and tasks refused while it runs. The store gains `tasks.<name>(payload)`
to start it and `running.<name>`, a reactive boolean. What must survive a reload goes on an
`Outbox.channel` (`apps/sidebar/src/ResetCounterStore.ts`, `docs/state-and-server-data.md`).

`run` may use services. Whatever it needs, the store's layer needs too, so provide it there once,
not inside `run`:

<<< packages/spar/test/tasks.test.ts#Priced

<<< packages/spar/test/tasks.test.ts#pricing

`Priced.layer` needs `Pricing`, and the type check says so until it is given:
`Priced.layer.pipe(Layer.provide(pricing))`. A real app provides its server client the same way.

### A store beside its view

<<< apps/sidebar/src/Notes.tsx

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

### Several tabs

A store placed with `TheStore.layerSaved` saves its state on the device in the same step as each
command, so a reload or a close straight after a click loses nothing, and it starts from what was
saved. It saves under `spar/state/<store key>`; give the definition `savedAs: "chat-room.v1"` to
save under a key of your own (a versioned key, one older code already reads, or a spec's name). Provide `Tabs.layerBrowser` in a browser and every open tab shows the same saved store: after
saving, a tab tells the others, and each reads the saved state again (on the broadcast message and
on the browser's own storage event, whichever arrives once the new value is visible). Two tabs that
write at the same moment end on whichever saved last. Without the layer a store behaves as if it
were the only tab.

## Outbox

`Outbox.Outbox.layer` (or `layerWith({ maxAttempts, attemptTimeout })`) needs a `KeyValueStore`.
Provide `Outbox.layerBrowser` in a browser: it follows the connection, lets one tab send
on each channel, and tells other tabs when something was added. Provide it to the app: what is provided to a
component's Effect is closed when that Effect has run. The service has `pending`, `dead`, `retry(key)` and
`discard(key)`.

## Events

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

## Handle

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

## Form

<<< apps/sidebar/src/Sidebar.tsx#ProjectForm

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

## Router

<<< apps/sidebar/src/routes.ts

<<< apps/sidebar/src/Shell.tsx#pages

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

## Overlay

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

## On a server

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

## One application, front to back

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

## Query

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

## Backend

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

## Timeline

`Timeline.note(kind, name, detail)` reports something that happened to whoever is recording; with
nobody recording it does nothing. Store commands, `UiState.set` and `update`, and route changes
report themselves; use it for data arriving from a server. Each note carries the trace and span it
happened in.

## Diagnostics

`Diagnostics.all` lists every `SPAR_` code with its kind (build, run, types or tools),
what happened and the fix; `Diagnostics.text(code, { said, in, at })` formats one report in the
agent format. It is also importable as `spar/diagnostics`, the same list is written to
`packages/spar/diagnostics.json`, and the reference page is
[Diagnostics](diagnostics.md). Tools that read Spar's output (an agent, a CI step) match on the
code.

## Devtools

The devtools are not part of an app. In development the Vite plugin adds them:

<<< apps/sidebar/vite.config.ts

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

### For agents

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

## App

`App.mount(component, { target, layer })` never returns; interrupting it unmounts everything. If a
component dies (a `SPAR_` refusal such as `SPAR_REACTIVE_GIVEN_ONCE`, or any defect), the app is cleared
and the cause is logged as an error, `App.mount stopped`, so it never fails silently.
`App.CrashReporter` is the reference to replace to receive crashes.

### Any renderer, chosen by a layer

Where a component is drawn is a `Renderer` service. `target` is the short way of giving the page's
own renderer, `Renderer.dom(target)`; leave `target` out and give a `Renderer` in `layer` instead.
The component and its view do not change between them, and an update writes the same one node.

| Renderer                                           | Where it draws                                                                        |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `Renderer.dom(target)`                             | The page, into `target`, with overlays above it                                       |
| `Renderer.into(target, overlays)`                  | Any document's element; `spar/renderer/memory`'s `page()` makes one outside a browser |
| `Terminal.layer(print)` (`spar/renderer/terminal`) | A document of its own, printed as text through `print` after each change              |
| `Renderer.html`                                    | Text, for a server: each value read once, with the markers the browser takes over by  |

<<< apps/demo/scripts/terminal.ts#program

<<< apps/ssr/scripts/render-page.tsx#rendered

(The first draws the demo's counter in a terminal, unchanged; the second renders a page as text with
`Renderer.html`.) The first three draw into a document
and keep it up to date, so `App.mount` takes them; `Renderer.html` writes a page once, so the
`Server` functions take it. Given the other kind, each says which renderer it needs.

## spar/testing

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

<<< packages/spar/test/replay.test.ts#replayedFrom

The replay runs each step's reducer from the recorded start, without running tasks: a task's
finish is replayed from the result that was logged. It succeeds with the last state, and fails at
the first step whose state differs with `Diverged` (`SPAR_REPLAY_DIVERGED`), which names the step
and gives the recorded and replayed states. An action the store no longer has fails with
`Store.UnknownAction`, and a state or payload its schemas no longer read with `Unreadable`
(`SPAR_REPLAY_UNREADABLE`).

## @spar/ui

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

### Headless

`@spar/ui/headless` has the behaviour without the markup or the look, for `Popover`, `Dialog`,
`AlertDialog`, `Drawer`, `Tooltip`, `PreviewCard`, `Menu`, `ContextMenu`, `Menubar`, `Tabs`, `Accordion`,
`Collapsible`, `ToggleGroup`, `CheckboxGroup`, `Toolbar`, `NavigationMenu`, `Table`, `Listbox`, `Combobox`,
`Autocomplete`, `Command`, `Calendar`, `RangeCalendar`, `DatePicker`, `DateRangePicker`, `MonthPickerInput`,
`YearPickerInput`, `DateField`, `TimeField`, `Avatar`, `Toast`, `Tree`, `FocusTrap`, `Carousel` and
`VirtualList`. `make` is yielded in a component and gives parts for what is always there. `popup` is yielded in a component of yours
wrapped in `View.portal` and gives parts for what exists while it is open. The accessible name of
`Dialog.panel`, of the `popup` of `Popover`, `PreviewCard` and `Menu`, and of `Tabs.make` is a `label`
that is a string or a `Reactive<string>`, so a name from a store follows it. You write the elements:

<<< apps/stories/src/HeadlessStories.tsx#HeadlessStory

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
