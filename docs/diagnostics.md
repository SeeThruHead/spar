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

### SPAR_PROP_READ_ONCE

A prop of a view is read outside its JSX, where it would be read once and never follow a change.

Fix: Read it in the JSX, as {props.count + 1}, or make the value in the component's Effect. Take the props whole, or name them plainly: no defaults, rest or nested patterns.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_EFFECT_IN_A_HOLE

An expression in a view changes something. It runs again whenever what it reads changes.

Fix: Change state in a handler or the component's Effect. To order or filter a list use toSorted, toReversed, toSpliced or filter, which make a new one.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_ROW_WITHOUT_A_KEY

A row of a list has no key, so it could not be told apart from the others when the list changes.

Fix: Give the row's element a key from the item: items.map((item) => <li key={item.id}>{item.name}</li>).

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_ROW_NOT_FOLLOWED

A row of a list is not one element made from the item, so the build cannot follow it.

Fix: Take the item alone (whole, or its fields by name) and return one element: no index, defaults, rest, statements or fragment. Put a choice inside the element, and filter the list before mapping it.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_VIEW_OF_NEEDS_A_FUNCTION

View.of was given something other than a view's name or a function written in place, or Props.view something other than a function written in place, so the build cannot see what it reads.

Fix: Write the view inside it: View.of((props: { readonly count: number }) => <p>{props.count + 1}</p>).

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_SPREAD_AFTER_HANDLER

An element has a spread after a handler, a ref or a use. What is in the spread silently replaces it.

Fix: Give behaviour as parts, which are joined: <button use={menu.trigger} onClick={mine}>. Or write the spread first, where what the element writes itself is what it has.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_TWO_SPREADS

An element has two spreads. The second silently replaces what both have: a handler, a ref, an id.

Fix: Give behaviour as parts, which are joined: <button use={[tip.trigger, menu.trigger]}>. Put plain props in one record.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_JSX_OUTSIDE_VIEW

JSX is in a place the build does not follow: a call, || or ??, or an expression of a function that is not a view.

Fix: In a view, choose with a ternary or && and draw a list with .map and a key. Give a view to Effect.map as View.of(view), and name a function used as a tag like a component.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_JSX_BEFORE_ITS_EFFECT

JSX given to Effect.succeed or Effect.as is made before that Effect runs, so the components in it miss the services it is provided and its place in the tree.

Fix: Make the JSX when the Effect runs: Effect.map(effect, (props) => <jsx />), or Effect.sync(() => <jsx />) when there is nothing to build.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_EFFECT_RUN_IN_VIEW

A view cannot run an Effect.

Fix: Yield the work in the component's Effect, the generator before the view, and return the result as a prop.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_STATE_OUTSIDE_STORE

A Ref, a SubscriptionRef or a variable that is assigned again is state the log cannot see.

Fix: Hold state in a Store (Store.Tag, placed with .layer or beside a view with .with) or in UiState.make, so every change is an action in the one log the devtools read.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_CHILD_NEEDS_A_SERVICE

A component drawn inside another needs a service that nothing above it provides: not the layer given to App.mount, and not a store beside a component it is drawn in. TypeScript cannot see this through JSX, so the build checks it.

Fix: Add the service's layer to the layer given to App.mount (or App.hydrate, or Server.render), or ship the store beside the component that needs it with TheStore.with(Component).

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_WAIT_IN_COMPONENT

A component's Effect does not wait. Whatever it waits for holds back every component below it, and their queries start late: a waterfall.

Fix: Declare the data with a Query and ask for it (yield* TheQuery.ask(input)); the handle is there at once and the view shows its status.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_BACKEND_AROUND_SPAR

fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon, FetchHttpClient.layer, a socket dialled with Socket.makeWebSocket and other client libraries go around Backend, so the call is not a span or an entry in the log.

Fix: Call a backend through Backend: Backend.rpc for an Effect RPC group, the HttpClient that Backend.layer provides for HttpApi and JSON clients, or Backend.layerSocket for a WebSocket.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_COMPONENT_WAITED

A component took a frame or more before its children could mount, so their queries started late.

Fix: Find what its Effect waits for, usually a service call that loads data, and move it to a Query the component asks for.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_QUERY_CHAIN

Requests ran one after another: each could start only when the one before had answered.

Fix: If a later request does not need the earlier answer, make its input from something that is there already (a route param, a prop, a store), so they start together. If it does need it, have the backend answer both in one call, or preload the page.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_PART_CRASHED

A part of the page crashed.

Fix: Read the defect that follows. If the part is wrapped in View.crash the rest of the page kept working; fix the cause in the component the report names.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_DUPLICATE_CALL

The same request was made again while an identical one was still on its way.

Fix: Load it once with a Query and let each component that needs it ask for it (yield* TheQuery.ask(input)): one request runs for each input and everyone shares the answer. Do not fetch in a component and pass the data down, and do not fetch the same thing once in each row.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_QUERY_INVALIDATES_ITSELF

A query was invalidated by its own load, which would load it again without end. That invalidate was refused: nothing was loaded again.

Fix: Take the invalidate out of the load, and out of what the load calls. Invalidate after a save, in the service method that saves. To load again as time passes, give the query refetchEvery.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_TYPING_REPLACED

A field the user typed in was given a different value by something that began before their last keystroke, so what they typed since was replaced.

Fix: A text input's value can only be UI state or a form field (anything else is a type error), so this comes from writing that UI state from something slow. Do not copy a saved or loaded value back into a field that is being edited. Keep what is typed as its own state (a form field or UI state) and keep the server's copy beside it: show the field as saved when the answer matches what was sent, and never write the answer into the draft. If the answer must win, apply it only when the field's text is still what was sent.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_REFUSALS_PILED_UP

A command was refused three times while one task of its store ran. Something kept asking for what the store would not do, usually a button that still looks pressable.

Fix: Show that the work is under way and stop offering the command while it runs: read store.running.<task> to disable or hide what sends it. If the command should work while the task runs, take it out of the task's refuses. If pressing again should start over, give the task mode: "switch" and leave it out of its own refuses.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_DUPLICATE_KEY

A keyed list has rows that share a key.

Fix: Give each row its own key in Reactive.mapBy, for example the row's id and not its index or label.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_UNKNOWN_ACTION

The log holds an action this store does not define.

Fix: Load the log into the version of the store that wrote it, or add the action back.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_COMPONENT_WITHOUT_A_NAME

A component has no name, so its place in the tree, its saved state and its trace would be told apart by nothing.

Fix: Make it with Effect.fn and its name: Effect.fn("Cart")(function* () { ... }, Effect.map(CartView)). A plain view is named by its constant. Where Bun runs the source without a build, such as a server, run it with --preload spar/transform/preload.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_VIEW_NOT_BUILT

A view made with View.of or Props.view was not built by Spar's plugin, so nothing in it would follow a change.

Fix: Build with sparJsx from spar/transform/vite or spar/transform/bun, or run Bun with --preload spar/transform/preload. Write it as View.of or Props.view, under those names.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_REACTIVE_GIVEN_ONCE

A value that changes was given to a component that reads its props once, so it would show the first value for good.

Fix: Make the child a View.of view, or have its props take a Reactive and give it View.live(props.value).

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_HANDLE_READ_AS_VALUE

A view tests UI state or a Reactive as if it were its value. It is a handle, so the test would always hold.

Fix: Type the prop as the value, which may be given reactive, and give it UiState.value(open) from the component's Effect.

Reported by: The build (the Vite or Bun plugin), with the file, line and column.

### SPAR_HANDLE_IN_A_CALL

A view gave UI state or a form's value to a call or on as it is, where its type is of a plain value or is not in the view's file, so it cannot tell whether the value or the handle is meant.

Fix: Give the view the value, UiState.value(open), or write the prop's type as UiState in the view's file.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_PART_GREW

A part that changes was given an attribute it did not start with, so nothing on the element follows it.

Fix: Give the part every attribute it may have from the start, as null when it has none. To use a part only sometimes, choose between two elements with a ternary.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_PARTS_DISAGREE

Two parts used on one element each set the same attribute, to different values.

Fix: Set it on the element itself, which wins over its parts, or use the parts on two elements.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_ATTRIBUTE_NOT_SET

An element was given an attribute, class, style, ref, markup or handler that it cannot be.

Fix: An attribute takes text, a number, true, false or nothing; a class or style record takes those of each name; ref takes a Handle, use takes Parts, markup takes Markup, and a handler an Effect, a UI write, a list of them or a function that gives one. Each but ref and a handler may be a Reactive of it.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_NOT_AN_ACTION

A handler gave something that cannot be run.

Fix: Give an Effect, a UI write (UiState.set, UiState.update), a list of them, or nothing.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_CHILD_NOT_DRAWN

A view was given something to show that cannot be drawn, such as a record, a function, true, an Effect or a Stream.

Fix: Give it text, a number, JSX, a list of these, or a Reactive of them: the record's field, Reactive.fromStream for a Stream, or a component for an Effect.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_ELEMENT_AFTER_TEXT

Something that was shown as text, or as nothing, became an element or a list, which a place for text cannot show.

Fix: Choose with a ternary or && whose arm is JSX: {props.icon && <>{props.icon}</>}.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_REACTIVE_IN_A_HOLE

An expression in a view follows a prop that changes and gives a Reactive or UI state, which would not be followed in turn.

Fix: Make that Reactive in the component's Effect, from the same source, and give the view its value.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_NO_VALUE_NOW

A handler read a prop that has no value to read at once, such as one made from a SubscriptionRef or a Stream.

Fix: Read it in an Effect the component returns as the handler, or make it with Reactive.fromStream, which holds the last value.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_COMPONENT_OUTSIDE_A_VIEW

A component was written in JSX that is not drawn by a component, so it has no services to run with.

Fix: Put the component's JSX in a view: a plain function, or the last step of an Effect component.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_NO_PAGE_ON_SERVER

There is no page on a server.

Fix: Do not measure, focus or scroll while rendering on the server. Do it in a handler or after the browser has taken over.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_NOT_ON_SCREEN

A test expected something and the screen never showed it.

Fix: Check the role and name asked for against what the view draws, and that the data it needs was provided in the test's layer.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_PLAY_NOT_SETTLED

A Play test waited for the page to stop changing, and it kept changing.

Fix: Look for work that never ends without waiting on time: a loop that writes on every round, or a stream that never pauses. Work that waits on time is moved with TestClock.adjust and does not keep a page from settling.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_PLAY_NOT_ON_PAGE

A Play test asked for something by role and name, and the settled page did not have it.

Fix: Check the role and name against what the view draws, and that the test's layer answers what the page needs. A Play waits only until the page settles; time that has to pass is moved with TestClock.adjust first.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_REPLAY_DIVERGED

A recorded session was replayed against the store, and one of its steps made a different state than it did when it was recorded.

Fix: Read the step the report names, and the recorded and replayed states beside it. If the change is a bug, fix the action's reducer. If the new state is right, record the session again from the devtools.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_REPLAY_UNREADABLE

A recorded session holds a state or payload that the store's schemas no longer read.

Fix: The store's state or that action's payload schema changed since the session was recorded. Record it again, or keep the old shape readable with a Schema transformation.

Reported by: The running app: an error's message, or an entry in the log.

### SPAR_NEEDLESS_WAIT

A query that takes no input was given one, such as a value made from another query. It would wait for that value for nothing, so it does not compile: the argument is not assignable to parameter of type 'void' (TS2345).

Fix: Ask for it with no argument, yield* TheQuery.ask(), so it starts with the others. Give a query an input made from another query's value only when its request needs that value.

Reported by: The TypeScript compiler, in the text of a type error.

### SPAR_UNHANDLED_FAILURE

Query.valueOf was given a query that can fail. It reads only the value, so a failure would show as nothing at all, as if still loading. It does not compile: the handle is not assignable to SPAR_UNHANDLED_FAILURE (TS2345).

Fix: Say what the view shows when it fails: Query.shown(handle, { loading, failed, loaded }) for every state, or Query.valueOr(handle, (error) => fallback) for a value to use in its place. Query.valueOf is for queries whose failure is Schema.Never.

Reported by: The TypeScript compiler, in the text of a type error.

### SPAR_REDUCER_STATE_UNTYPED

A store action's reducer has no type on its state parameter, so the store's state is unknown. The compiler then also says a command comes from an index signature (TS4111) or is possibly undefined (TS2722).

Fix: Give the reducer its state type: Store.action(Payload, (state: State, payload) => ...). Every reducer in the store needs it.

Reported by: The TypeScript compiler, in the text of a type error.

### SPAR_ROUTE_UNDER_CLOSED

A route was declared under a route that does not end with /*.

Fix: End the parent route's path with /* so it is a layout that has routes under it.

Reported by: The TypeScript compiler, in the text of a type error.

### SPAR_TOOL_NO_STORE

An agent asked about a store the open app does not have.

Fix: Call list_stores for the ones there are.

Reported by: The agents' server, as the reason a tool call failed.

### SPAR_TOOL_NO_COMPONENT

An agent asked about a place where no component is mounted.

Fix: Call list_components for the ones there are.

Reported by: The agents' server, as the reason a tool call failed.

### SPAR_TOOL_NO_UI_STATE

An agent set UI state that is not there, or with a value that does not fit its Schema.

Fix: Call get_ui_state for each component's UI state by path and name, and send a value of the same shape.

Reported by: The agents' server, as the reason a tool call failed.

### SPAR_TOOL_NO_TOOL

The shell command named a tool the agents' server does not have.

Fix: Run "tools" to list the ones there are.

Reported by: The agents' server, as the reason a tool call failed.

### SPAR_TOOL_NO_PAGE

An agent chose a page that is not open.

Fix: Call list_pages for the ones there are.

Reported by: The agents' server, as the reason a tool call failed.

### HOUSE_NO_LOOPS

A for, for-in, for-of, while or do-while loop.

Fix: Use Array methods, Effect.forEach or recursion.

Reported by: The linter, as house(no-loops), with the file and line.

### HOUSE_NO_LET

A let or var declaration.

Fix: Use const. Where a value is built in steps, give each step its own name or use a reduce.

Reported by: The linter, as house(no-let), with the file and line.

### HOUSE_NO_MUTATION

A property assignment, Object.assign onto an existing value, or a method that changes an array in place.

Fix: Build a new value: spread into a new object or array, or use toSorted, toReversed and the like.

Reported by: The linter, as house(no-mutation), with the file and line.

### HOUSE_NO_COMMENTS

A comment in the code.

Fix: Remove it and let names, types and structure carry the meaning.

Reported by: The linter, as house(no-comments), with the file and line.

### HOUSE_NO_NESTED_IF

An if inside an if.

Fix: Use guard clauses that return early, or move the inner condition into a named helper.

Reported by: The linter, as house(no-nested-if), with the file and line.

### HOUSE_NO_MULTILINE_LOGICAL

A chain of && or || that runs over several lines.

Fix: Move the condition into a named helper made of one-line guard clauses.

Reported by: The linter, as house(no-multiline-logical), with the file and line.

### HOUSE_NO_CASTS

A type cast (as, or an angle-bracket assertion).

Fix: Restructure until it typechecks: decode with a Schema, narrow with a guard, or fix the type at its source.

Reported by: The linter, as house(no-casts), with the file and line.

### HOUSE_DETERMINISTIC

Date, Date.now, Math.random or crypto used directly.

Fix: Use DateTime and the Clock and Crypto services, so time and randomness can be set in a test.

Reported by: The linter, as house(deterministic), with the file and line.

### HOUSE_RUN_AT_ENTRY_ONLY

Effect.run* or runMain outside an entry point.

Fix: Return the Effect and let src/main.ts, or a file in scripts/ or tools/, run it.

Reported by: The linter, as house(run-at-entry-only), with the file and line.

### HOUSE_NO_GEN_WRAPPER

A function whose whole body returns Effect.gen.

Fix: Write it as Effect.fn or Effect.fnUntraced.

Reported by: The linter, as house(no-gen-wrapper), with the file and line.
