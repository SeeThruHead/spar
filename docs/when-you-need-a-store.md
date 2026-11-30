# When you need a store

You need one when state has to outlive the component that made it, or when components that are not
parent and child both need it. Otherwise a ref inside the component is enough, passed down as an
ordinary prop.

## Can you do without Spar's stores?

Yes. A `SubscriptionRef` inside an Effect service already is a store: defined once, given with a
Layer, read by any component, and alive outside rendering.

<<< packages/spar/test/renderGuide.tsx#Counts

That is the [render core](render-core.md) alone.

## What a Spar store adds

Names and schemas for changes. The same counter as a `Store.Tag`:

<<< apps/demo/src/counter/CounterStore.ts

Because each change has a name and a payload that can be written down:

- every change is in one log, in order, and replaying the log gives the same state;
- the devtools and an agent can read it, step back through it and branch from any moment;
- a task can say once which commands are refused while it runs, and no reducer has to check;
- the state can be sent from a server, or kept on the device and come back after a reload.

If you want none of these, you do not need one.

## Which kind of state is it?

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
