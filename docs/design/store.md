# Design: the store as a state monad, the log as a record

Status: a proposal for Shane to read. Nothing here is built yet. Where this page names an API
that exists today it says so; every other name is new.

## What changes, in one paragraph

A store holds its state; it does not rebuild it from history. A handler is an Effect that runs
with its store in context and changes it with `get`, `set`, `update` and `modify`, the way a
state monad would, with no reducers. Every handler call is written down as one log entry: what
was asked, with what input, under which span, what it changed, which calls it made and how it
ended. The log is a record kept in memory for devtools, time travel, traces and tests; it is not
how the state is stored, and nothing is kept on the device unless the store asks for it with one
line. Telemetry comes first: one trace runs from the click through handlers, calls, the network
and the backend and back, and every log entry knows which span it ran in, what caused it and
what it led to.

## 1. A store holds its state

```ts
const CartState = Schema.Struct({
  lines: Schema.Array(Line),
  saving: Schema.Boolean,
  notice: Schema.NullOr(Schema.String),
})

class Cart extends Store.Tag<Cart>()("shop/Cart", {
  state: CartState,
  initial: { lines: [], saving: false, notice: null },
  handlers: {
    added: Store.handler(Line, { concurrency: "concurrent" }, (line) =>
      Cart.update((cart) => ({ ...cart, lines: [...cart.lines, line] })),
    ),
    checkout: Store.handler(Schema.Void, { concurrency: "exclusive" }, function* () {
      yield* Cart.update((cart) => ({ ...cart, saving: true }))
      const orders = yield* Orders
      const placed = yield* Effect.result(orders.place(yield* Cart.get))
      yield* Cart.update((cart) =>
        Result.match(placed, {
          onSuccess: () => ({ ...cart, lines: [], saving: false, notice: "Ordered" }),
          onFailure: (error) => ({ ...cart, saving: false, notice: error.message }),
        }),
      )
    }),
  },
}) {}
```

- `Store.Tag`, `state`, `Schema` for the state and selectors stay as they are today. `actions`,
  `tasks` and `refuses` go (section 8 says how).
- The state lives in one cell, as it does now (`State.slot` over the UI tree). There is no replay
  of history to build it: the initial value, a value restored from the device, or a value sent
  from the server is the state.
- A component reads it the way it does today, through selectors and `store.state`, and calls a
  handler with `store.handlers.checkout()`. Calling a handler is the only way to change a store
  from outside it.

## 2. A handler is an Effect, and the store is its state monad

Inside a handler the store gives four Effects:

| Effect           | Does                                                                            |
| ---------------- | ------------------------------------------------------------------------------- |
| `Cart.get`       | the state now                                                                   |
| `Cart.set(next)` | replaces it                                                                     |
| `Cart.update(f)` | `f(now)` becomes the state                                                      |
| `Cart.modify(f)` | `f(now)` gives `[answer, next]`; `next` becomes the state, `answer` is returned |

Each of them needs `Store.Handling<Cart>` in its context, a service only a running handler of
`Cart` provides. So a component, a query's load or a service that is not a handler cannot change
the store: it is a type error, not a convention. That is what makes the log complete without a
build rule.

**One step is one synchronous write.** `update` and `modify` run their pure function and write
the result in one synchronous step, with no Effect inside it. Two handlers running at once
interleave between steps, never inside one, so a step always works on the newest state and an
update is never lost. A handler that reads with `get`, waits for a call and then writes the value
it read earlier can still overwrite a change made meanwhile; writing with `update` from the state
it is given is the rule, and the devtools show it when a handler sets a value computed before a
wait (section 6, "stale write").

**Several stores in one step.** JavaScript runs one thing at a time, so a synchronous step over
two stores is already atomic. `Store.step([Cart, Stock], ([cart, stock]) => [cart2, stock2])`
writes both in one step, needs both `Handling` services, and is one entry's change in each
store's log.

**Why not Effect's STM.** Effect 4.1 has `Effect.tx` with `TxRef` and `TxSubscriptionRef`
(read from `effect/src/Effect.ts`, `TxRef.ts`). A transaction is optimistic: its body runs again
on a conflict, and `Effect.txRetry` waits until a value it read changes. Running the body again
means a handler's calls would run again, so only pure steps could be transactions, and pure steps
over in-memory state are atomic already without one. What STM would add is waiting for a
condition; that is `Store.until(Cart, (cart) => !cart.saving)`, built on the state's changes,
which needs no journal. So: no STM. If stores one day live in a worker and are written from two
threads, `TxRef` is the right cell, and the API above does not change.

## 3. Each handler call is one log entry

```ts
type Entry = {
  readonly seq: number // one counter for the whole app, as today
  readonly store: string // "shop/Cart"
  readonly handler: string // "checkout"
  readonly input: Schema.Json // encoded with the handler's Schema
  readonly traceId: string
  readonly spanId: string // the span the handler ran in
  readonly causedBy: number | null // the entry whose handler called this one, or null for a user event
  readonly event: string | null // "click Checkout" when a user event began it
  readonly steps: ReadonlyArray<Step> // one per set, update or modify
  readonly calls: ReadonlyArray<Call> // services it called: name, span, encoded answer when it has a Schema
  readonly outcome: "running" | "done" | "failed" | "interrupted" | "refused" | "dropped"
  readonly startedAt: number
  readonly endedAt: number | null
}

type Step = { readonly at: number; readonly before: unknown; readonly after: unknown }
```

- **Always on, cheap.** An entry holds the state before and after each step by reference.
  States are immutable values, so keeping them costs only what the new values cost, and nothing is
  encoded while the app runs. A diff (Effect's `JsonPatch.get` on the encoded states) is made only
  when something reads it: the devtools, an export, a bug report.
- **Bounded.** The log keeps the last 500 entries by default (`Store.logLimit`), and the state
  before the oldest one, so time travel can still start there. Older entries are dropped.
- **Time travel is reading a step's state.** No replay is needed to go back: each step keeps the
  state it made. Going back shows that state everywhere, as `travelTo` does now; forking from a
  moment sets every store to its state at that moment and drops what came after.
- **Persisting the log is a choice** made where the app is built (`Log.layerSaved`, or the bug
  report's export), never how a store keeps its state.
- **A refused or dropped call is an entry too,** with the outcome and the handler that held the
  lane, so "nothing happened when I clicked" is always explained.

## 4. Concurrency is declared on the handler

Every handler states one of four, and there is no default, so a new handler cannot forget:

| Policy         | When it is called while another handler of its lane runs                 |
| -------------- | ------------------------------------------------------------------------ |
| `"exclusive"`  | it is refused (an entry with outcome `refused`)                          |
| `"queue"`      | it waits for the lane, then runs; callers are not blocked                |
| `"switch"`     | the running one is interrupted (outcome `interrupted`) and this one runs |
| `"concurrent"` | it runs at once, beside anything                                         |

A lane is the store unless the handler names one (`lane: "upload"`). Only handlers that are
running hold their lane, so a synchronous handler holds it for no time at all. The reset counter
of `docs/beside-effect-ui.md` becomes: `reset` is `"exclusive"` and waits two seconds; `added` is
`"exclusive"` and instant. While `reset` runs, both are refused; `added` never blocks anything.
This replaces `refuses` lists, where a new action had to be added to every list that should
refuse it.

`store.running.checkout` stays, worked out from the log's running entries, and
`SPAR_REFUSALS_PILED_UP` stays.

## 5. Durability is one line, and opt-in

```ts
class Drafts extends Store.Tag<Drafts>()("mail/Drafts", {
  state: DraftsState,
  initial: { drafts: [] },
  durable: true,
  handlers: {
    saved: Store.handler(
      Draft,
      {
        concurrency: "concurrent",
        sends: (draft, idempotencyKey) => Mail.saveDraft(draft, idempotencyKey),
      },
      (draft) => Drafts.update((now) => withDraft(now, draft)),
    ),
  },
}) {}
```

- **`sends`** is the server write a handler makes, given the input and an idempotency key. The
  key is the entry's id, made once per call, so a retry is the same write. Every server write gets
  one, durable or not. An app that already has an id for the write (a command id made before the
  handler runs) gives it with `key: (input) => input.commandId`, and that is the key instead.
- **`answered`** is a step run with the server's answer once the send is confirmed:
  `answered: (answer, input) => Drafts.update(...)`, such as the position the server accepted the
  write at. For a durable send that lands after a reload it runs as a new entry linked to the one
  that queued it, so the state it changes is the state then, not the state at the click.
- **Without `durable`** nothing is kept on the device. The handler's local steps run, then `sends`
  runs in the handler's fiber with the retry schedule, and its failure is the entry's outcome.
  A reload loses what was not sent. No outbox, no storage, no cost.
- **With `durable: true`** (or `{ savedAs: "key" }`) the store's state is saved on the device
  after each handler that changed it, and each `sends` is put in the outbox, saved first, sent in
  order, retried until confirmed, given up with a reason after the limit, as `Outbox` does today.
  Two changes to that, asked for by macro-log: the limit is a schedule that can run without end
  (a long outage must not bury a write after 8 tries), and `sends` says which failures are worth
  retrying, `retryOn: (error) => boolean`. A failure it rejects, such as a definite refusal from
  the server, is dead at once with its reason, instead of being turned into a defect to stop the
  retries.
  The handler returns once the write is saved, not sent. A query that shows the same data reads
  the unsent writes, as `Query.sending` does today.
- The outbox is the engine underneath and stays as it is (one owner per channel across tabs,
  dead letters). Apps no longer call `Outbox.channel` themselves. Each store has its own channel,
  so `store.sends.pending` and `store.sends.dead` are that store's unsent and given-up writes,
  for the page to show.

**A server stream that changes a store.** Only handlers write, so a long-lived stream (an RPC
stream of events after a position, a socket) is a feed: `feeds: { events: Store.feed((board) =>
api.eventsAfter(board.position), (event) => Board.update(...)) }`. The store runs it for its whole life, and each element is a step
of its own entry (`handler: "events"`), so the log stays bounded and each change from the server is
in it with the span of the message that carried it. When the stream ends or fails, the feed's
schedule starts it again, from the position the state holds.

## 6. Telemetry: one trace, and the cause of everything

This is the most important part, so it is specified to the attribute.

**Spans.**

| Span                              | Parent                                   | Attributes                                                      |
| --------------------------------- | ---------------------------------------- | --------------------------------------------------------------- |
| `click Checkout` (a user event)   | none: a new trace                        | `spar.event`, `spar.element` (role and name)                    |
| `shop/Cart/checkout` (a handler)  | the event, or the handler that called it | `spar.store`, `spar.handler`, `spar.entry` (seq), `spar.policy` |
| `Orders.place` (a service call)   | the handler                              | the service's own                                               |
| `POST /orders` (Effect's client)  | the call                                 | Effect's, with `traceparent` sent                               |
| the backend's spans               | the POST, through `traceparent`          | the backend's own                                               |
| `Outbox.deliver` (a durable send) | linked, not parented, to the handler     | `spar.outbox.attempt`, `spar.entry`                             |
| `shop/Cart/checkout step 2`       | span events on the handler, not spans    | the step's index                                                |

- Effect's HTTP client already sends `traceparent` and `b3` (`effect/src/http/HttpTraceContext.ts`)
  and Effect RPC carries the span to the server, so the backend's spans join the page's trace with
  no Spar code. Spar's part is to make sure every handler, call and send runs inside the span that
  caused it.
- A durable send can happen after a reload, when the handler's span is long closed. It is a new
  span with a link to the handler's span (stored with the outbox item, as the trace is today), so
  the waterfall shows the retry joined to the click that caused it.
- **The causal chain.** Each entry records `causedBy` (the entry whose handler called it, carried
  in the fiber's context the way the loads are now) and its span. The devtools show, for any entry:
  the event that began it, the entries it led to, its calls and how they ended, and the backend's
  spans under them. For any span: the entry it belongs to. This is where Effect UI is ahead today
  (each message links to what sent it); this design matches it and adds the network.
- **Production export.** `Telemetry.layer({ url, sample })` sends OTLP to the app's own origin
  (forwarded to the collector, as `apps/demo` does now). Sampling: a ratio of traces, and every
  trace whose handler failed, kept by holding a trace's spans in memory until its root ends. What
  a span may carry is an allowlist: names, ids, policies and outcomes always; inputs and answers
  only for Schema fields marked `Telemetry.exported`, and a `Redacted` field never. The cost is a
  bench case before it ships: a handler with three steps and one call, tracing off, on, and on
  with export, with a budget for each.
- **A bug report** is the log window plus the span buffer plus the call answers, one JSON file
  (`Devtools.report`). Loading it in the devtools shows the page's states, steps through the
  entries, and draws the trace; section 7 turns it into a test.
- **Stale write.** When a `set` writes a value read before a wait while another entry changed the
  store meanwhile, the devtools mark the step. It is a warning in development and nothing in
  production.

## 7. Tests as strong as Effect UI's, then stronger

**Stores as stories, with no browser and no clock.**

```ts
it.effect("a failed order keeps the lines and says why", () =>
  Effect.gen(function* () {
    const story = yield* Store.story(Cart, { calls: [Orders] })

    yield* story.call("added", lamp)
    yield* story.call("checkout")
    expect(story.state.saving).toBe(true)
    expect(story.pending).toEqual([{ call: "Orders.place", input: { lines: [lamp] } }])

    yield* story.fail("Orders.place", new Refused({ message: "Out of stock" }))
    expect(story.state).toEqual({ lines: [lamp], saving: false, notice: "Out of stock" })
    expect(story.log.map((entry) => [entry.handler, entry.outcome])).toEqual([
      ["added", "done"],
      ["checkout", "done"],
    ])
  }),
)
```

`calls: [Orders]` gives a scripted `Orders` where every method parks until the test answers it,
so the order in which calls end is the test's to choose.

**Screens as data.** A test renderer over Spar's render core that keeps the page as a tree in
memory, finds by role and name, clicks and types, and records each node update. Spar's views run
once and update nodes, so the record is exactly what changed, which is a stronger assertion than
"the screen looks like this now". `spar/renderer/memory` (happy-dom) is where it starts.

**No unhandled failure.** A handler's error type must be `never`: an error is turned into state
inside it. `Store.handler` refuses any other with a type naming the error
(`SPAR_UNHANDLED_FAILURE`, which exists for queries today).

**Replay a real log as a test.** `Store.replay(Cart, report)` runs each entry's handler again with
its recorded input, answers each call with its recorded answer, and compares every step's state
and every call's input with the record. A bug report becomes a failing test in one line.

**Properties over random sequences.** `Store.check(Cart, { calls, model, invariant })` makes random
sequences of handler calls from the handlers' Schemas and random orders of answering their calls,
runs them against the store and a model (a plain function from the same calls to the expected
state), and checks the invariant after every step. `Store.explore` does the same breadth first up
to a depth and says whether every reachable state was seen. Effect UI added both on 27 Nov
(`Story.check`, `Story.explore`); Spar's version runs the real handlers and the real concurrency
policies, so refusals and switches are part of what is explored.

**Stronger than Effect UI in two places.** A story's calls are the store's real service calls, so
the test knows which spans and which network writes a click makes. And the replay runs against the
whole app's log, across stores and the outbox, not one component's path.

## 8. What changes for existing code

| Today                                        | After                                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Store.action(schema, reduce)`               | `Store.handler(schema, { concurrency: "concurrent" }, (p) => S.update((s) => reduce(s, p)))`; `Store.action` stays as this shorthand |
| `Store.task(schema, { run, finish, mode })`  | a handler that runs, then updates; `mode` becomes its `concurrency`                                                                  |
| `refuses: [...]` on a task                   | `"exclusive"` on the task and on each handler it refused                                                                             |
| `store.commands.x`, `store.tasks.x`          | `store.handlers.x`                                                                                                                   |
| `savedAs`, `layerSaved`                      | `durable: true` or `durable: { savedAs }`                                                                                            |
| `Outbox.channel`, `Query.sending`            | a handler's `sends`; the outbox stays underneath                                                                                     |
| replaying a store's entries to rebuild state | gone; states are kept per step                                                                                                       |
| `UiState.make`                               | stays, as a store with one handler, logged the same way                                                                              |
| the Timeline's `command` entries             | the store log's entries; the Timeline keeps routes, queries and calls                                                                |

Steps, each leaving both apps working:

1. Add `Store.handler` beside `actions` and `tasks` in the same store, and the new log entries
   beside the old. Nothing existing changes.
2. The devtools read the new entries; the causal chain and the span attributes go in.
3. The floor planner moves store by store. Its stores are small (`NoticeStore`, `LastPlanStore`),
   and its server writes go through `Outbox.channel` and `Query.sending` in `Changes.ts`, which
   become `sends` on a durable store.
4. The bins app's `PlanStore` has 10 actions and 12 tasks, all `queue` or `switch` and none with
   `refuses`, so each maps one to one.
5. `Store.task`, `refuses`, `savedAs` and replay from history are removed, with a `SPAR_` code
   naming the replacement for anything still using them.

## 9. Beside Effect UI, honestly

Read from Effect UI's source at 9a74c82 (1 Dec 2026).

| Requirement                    | Effect UI                                                                 | Spar after this design                                                 |
| ------------------------------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| State as data                  | each component's Model, with a Schema                                     | each store's state, with a Schema                                      |
| Every change in a log          | `MessageLog`, off unless provided (a development and test hook)           | always on, bounded, in memory                                          |
| Time travel                    | the devtools paint each instance's recorded Model                         | each step keeps its state; go back and fork                            |
| Replay                         | `Story.fromLog` replays one component's path, purely                      | `Store.replay` replays the app's log with recorded call answers        |
| Deterministic tests            | `Story`, `Scene`, `HtmlScene`, no browser or clock; `check` and `explore` | stories, the memory renderer, `check` and `explore` (all to build)     |
| Causal trace                   | each message links to what sent it; Commands and query loads are spans    | the same, plus the network and the backend in one trace                |
| Agents read it                 | the devtools' tools read the log                                          | the devtools MCP reads the log and the trace                           |
| Rules that cannot be forgotten | `update` matches messages with `match`, which must cover every tag        | concurrency required on every handler; writes only in handlers (types) |
| Offline                        | not in the core                                                           | one line, `durable`                                                    |

Where Effect UI still wins after this:

- **Every message of a component is in one place.** Its `update` is the whole behaviour, and its
  exhaustive `match` makes the compiler check it handles every message. Spar's handlers are separate Effects; reading a store's
  behaviour means reading each.
- **Pure update.** An Effect UI `update` returns the next Model and the Commands to run, so a test
  can compare Commands without running them. A Spar handler runs its calls; its test scripts them
  instead.
- **It already exists.** `Story.check` and `Story.explore` ship today; every test API in section 7
  is still to be built.
- **It is Effect's own,** and the one an Effect user meets first.

## Open questions for Shane

- Should `Store.action` stay as the shorthand for a one-step handler, or should every store write
  `Store.handler` so there is one way?
- Should `"exclusive"` refuse silently (a log entry and a devtools mark), or also be readable by
  the view (`store.refusing.checkout`) so a button can show it is busy? Today `running` covers it.
- How many entries should the log keep by default: 500, or by memory (a few megabytes)?
