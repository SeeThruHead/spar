import { check } from "spar/transform/check"

type Expectation = {
  readonly file: string
  readonly rule: string
  readonly by: "types" | "build"
  readonly expect: string
}

type Proof = Expectation & {
  readonly source: string
  readonly errors: ReadonlyArray<string>
  readonly holds: boolean
}

const root = new URL("..", import.meta.url).pathname

const expectations: ReadonlyArray<Expectation> = [
  {
    file: "props-schema-of-another-type.tsx",
    rule: "Giving a component a props Schema that is not of its props",
    by: "types",
    expect: "No overload matches this call",
  },
  {
    file: "route-missing-param.ts",
    rule: "Navigating to a route without the params its path needs",
    by: "types",
    expect: "Property 'id' is missing",
  },
  {
    file: "route-with-the-wrong-page.ts",
    rule: "Giving a route a page whose props are not that route's params",
    by: "types",
    expect: 'Route<{ readonly name: string; }, "/people/:name">\' is not assignable',
  },
  {
    file: "route-params-without-a-schema.ts",
    rule: "Declaring a route whose path has params without a Schema for them",
    by: "types",
    expect: "is not assignable to parameter of type 'never'",
  },
  {
    file: "route-under-missing-a-parent-param.ts",
    rule: "Declaring a route under another without the params of the whole path",
    by: "types",
    expect: 'PathParams<"/teams/:team/members/:member">',
  },
  {
    file: "route-under-a-closed-route.ts",
    rule: "Declaring a route under one that does not end with /*",
    by: "types",
    expect: "the parent route must end with /* to have routes under it",
  },
  {
    file: "query-without-input-waits.ts",
    rule: "Giving a query that takes no input a value from another query, so it waits for nothing",
    by: "types",
    expect: "not assignable to parameter of type 'void'",
  },
  {
    file: "query-interval-as-a-bare-number.ts",
    rule: "Giving a query's polling interval as a bare number, which would read as milliseconds",
    by: "types",
    expect: "Type 'number' is not assignable",
  },
  {
    file: "task-refusing-an-unknown-action.ts",
    rule: "Naming, in what a store task refuses while it runs, an action or task the store does not have",
    by: "types",
    expect: 'readonly refuses: readonly ("added" | "reset")[]',
  },
  {
    file: "task-whose-failure-is-unhandled.ts",
    rule: "Giving a store task an Effect that can fail, with nothing in the task saying what its failure does to the state",
    by: "types",
    expect:
      "Type 'Effect<never, string, never>' is not assignable to type 'Effect<void, never, never>'",
  },
  {
    file: "query-read-without-its-failure.ts",
    rule: "Reading the value of a query that can fail with nothing to show for its failure",
    by: "types",
    expect: "SPAR_UNHANDLED_FAILURE",
  },
  {
    file: "reducer-without-a-state-type.ts",
    rule: "Writing a store action's reducer without a type on its state parameter",
    by: "types",
    expect: "SPAR_REDUCER_STATE_UNTYPED",
  },
  {
    file: "route-schema-missing-a-path-param.ts",
    rule: "Giving a route a Schema that lacks a param its path names",
    by: "types",
    expect: 'PathParams<"/threads/:id">',
  },
  {
    file: "mount-missing-layer.ts",
    rule: "Mounting without a layer the tree needs",
    by: "types",
    expect: "Layer<NoInfer<CounterStore>",
  },
  {
    file: "modal-outside-a-portal.ts",
    rule: "Giving a component modal behaviour without mounting it in a portal",
    by: "types",
    expect: "Layer<NoInfer<OverlayLayer>",
  },
  {
    file: "mount-unhandled-error.ts",
    rule: "Mounting a component whose error nobody recovers",
    by: "types",
    expect: "Effect<Element, ThreadLoadFailed, MailApi>' is not assignable",
  },
  {
    file: "pending-before-recover.ts",
    rule: "Showing a placeholder for a load whose failure is unhandled",
    by: "types",
    expect: "Effect<Element, ThreadLoadFailed",
  },
  {
    file: "recover-wrong-tag.ts",
    rule: "Recovering an error by a tag name instead of its Schema",
    by: "types",
    expect: "Argument of type 'string' is not assignable to parameter of type 'Codec<",
  },
  {
    file: "connected-component-in-jsx.tsx",
    rule: "Using a wrapped component that can still fail as a JSX tag (its error would be lost)",
    by: "types",
    expect: "cannot be used as a JSX component",
  },
  {
    file: "failing-effect-as-a-tag.tsx",
    rule: "Using a component that is an Effect that can still fail as a JSX tag",
    by: "types",
    expect: "cannot be used as a JSX component",
  },
  {
    file: "effect-child-needs-a-service.tsx",
    rule: "Drawing a component that is an Effect whose service nothing above it provides",
    by: "build",
    expect: "child-needs-a-service",
  },
  {
    file: "component-without-a-name.tsx",
    rule: "An Effect component that does not name itself with Effect.fn",
    by: "build",
    expect: "component-without-a-name",
  },
  {
    file: "split-can-fail.tsx",
    rule: "Loading later a component that can fail with an error nobody recovers",
    by: "types",
    expect: "Effect<Element, Missing, never>",
  },
  {
    file: "split-needs-a-service.tsx",
    rule: "Mounting a component loaded later without the service it needs",
    by: "types",
    expect: "CounterStore",
  },
  {
    file: "prop-read-once.tsx",
    rule: "Reading a prop of a plain view outside its JSX, where it would never follow a change",
    by: "build",
    expect: "prop-read-once",
  },
  {
    file: "effect-in-a-hole.tsx",
    rule: "Changing something in an expression of a plain view",
    by: "build",
    expect: "effect-in-a-hole",
  },
  {
    file: "view-of-needs-a-function.tsx",
    rule: "Giving View.of a function the build cannot read",
    by: "build",
    expect: "view-of-needs-a-function",
  },
  {
    file: "plain-view-wrong-prop.tsx",
    rule: "Giving a plain view a reactive of the wrong type",
    by: "types",
    expect: "is not assignable to type",
  },
  {
    file: "plain-view-given-ui-state.tsx",
    rule: "Giving UI state, which is a handle, where a plain view reads its value",
    by: "types",
    expect: "is not assignable to type 'boolean | Derived<boolean>'",
  },
  {
    file: "two-spreads.tsx",
    rule: "Spreading two records on one element, where the second replaces the first's handlers",
    by: "build",
    expect: "two-spreads",
  },
  {
    file: "spread-after-handler.tsx",
    rule: "Spreading a record after a handler, a ref or a use, where what it has replaces them",
    by: "build",
    expect: "spread-after-handler",
  },
  {
    file: "part-with-a-class.ts",
    rule: "Giving a part a class: a part is behaviour, and looks are the element's own",
    by: "types",
    expect: "'class' does not exist in type",
  },
  {
    file: "input-part-on-a-button.tsx",
    rule: "Using an input's part on another element, where what it reads is not there",
    by: "types",
    expect: "Type 'InputPart' is not assignable",
  },
  {
    file: "input-part-bound-to-a-store.ts",
    rule: "Binding the text of an input's part to a store, where what is typed could be replaced",
    by: "types",
    expect: "is not assignable to parameter of type 'InputPartAttributes'",
  },
  {
    file: "host-element-from-a-view.tsx",
    rule: "Reaching a hosted element from a view: only the Effect it is handed to has it",
    by: "types",
    expect: "Property 'element' does not exist",
  },
  {
    file: "ref-callback.tsx",
    rule: "Reaching an element by a ref callback in a view",
    by: "types",
    expect: "is not assignable to type 'Handle'",
  },
  {
    file: "host-part-on-another-element.tsx",
    rule: "Using the part of one kind of element on another",
    by: "types",
    expect: "is not assignable to type 'Used<Part | PartOn<\"div\">>'",
  },
  {
    file: "function-tag-wrong-prop.tsx",
    rule: "Giving a function used as a tag a Reactive of another type than its prop",
    by: "types",
    expect: "is not assignable to type",
  },
  {
    file: "reactive-prop-tested.tsx",
    rule: "Testing a prop typed as a Reactive as if it were its value",
    by: "build",
    expect: "handle-read-as-value",
  },
  {
    file: "condition-in-an-old-view.tsx",
    rule: "Choosing between JSX in a function given to Effect.map without View.of",
    by: "build",
    expect: "jsx-only-in-views",
  },
  {
    file: "jsx-after-or.tsx",
    rule: "JSX in an expression of a plain view that is neither a condition nor &&",
    by: "build",
    expect: "jsx-only-in-views",
  },
  {
    file: "row-without-a-key.tsx",
    rule: "A row of a list in a plain view with no key",
    by: "build",
    expect: "row-without-a-key",
  },
  {
    file: "row-not-followed.tsx",
    rule: "A row of a list in a plain view told apart by its place",
    by: "build",
    expect: "row-not-followed",
  },
  {
    file: "ui-state-tested-in-a-view.tsx",
    rule: "Testing UI state the component made as if it were its value",
    by: "build",
    expect: "handle-read-as-value",
  },
  {
    file: "ui-state-prop-tested.tsx",
    rule: "Testing a prop that is UI state as if it were its value",
    by: "build",
    expect: "handle-read-as-value",
  },
  {
    file: "props-view-takes-values.tsx",
    rule: "Declaring a prop of a view as a Reactive, where every prop takes a value or a Reactive",
    by: "types",
    expect: "A view's props are plain",
  },
  {
    file: "jsx-before-its-effect.tsx",
    rule: "Giving JSX to Effect.succeed, which makes it before the Effect runs",
    by: "build",
    expect: "jsx-inside-its-effect",
  },
  {
    file: "handler-needs-a-service.tsx",
    rule: "A view reaching a service through an event handler",
    by: "types",
    expect: "CounterStore",
  },
  {
    file: "child-needs-a-service.tsx",
    rule: "Drawing a child component that needs a service the app's layer does not provide",
    by: "build",
    expect: "child-needs-a-service: CountLabel, drawn in Page, needs CounterStore",
  },
  {
    file: "input-bound-to-a-store.tsx",
    rule: "Binding a text input's value to a store selector, so the store's echo replaces what is typed",
    by: "types",
    expect: "is not assignable to type 'InputElement'",
  },
  {
    file: "ui-state-in-command.ts",
    rule: "Passing UI state to a store command",
    by: "types",
    expect: "is not assignable to type 'string'",
  },
  {
    file: "ui-state-in-a-service.ts",
    rule: "Creating UI state outside a component (in a service)",
    by: "types",
    expect: "ViewScope",
  },
  {
    file: "ui-state-written-from-a-service-listener.ts",
    rule: "Changing UI state from a document listener that a service set up",
    by: "types",
    expect: "ViewScope",
  },
  {
    file: "ui-state-seeded-from-store.ts",
    rule: "Seeding UI state from a store selector",
    by: "types",
    expect: "Reactive<number>' is not assignable to parameter of type 'number'",
  },
  {
    file: "component-props-without-a-schema.ts",
    rule: "Giving Props.of something that is not a Schema for each prop",
    by: "types",
    expect: "Type 'number' is not assignable to type",
  },
  {
    file: "backend-error-unhandled.ts",
    rule: "Mounting a component that calls the backend without handling the failure its contract names",
    by: "types",
    expect: "Effect<Element, ThreadGone, Protocol | Scope>' is not assignable",
  },
  {
    file: "store-without-a-state-schema.ts",
    rule: "Declaring a store whose state has no Schema",
    by: "types",
    expect: "Property 'state' is missing",
  },
  {
    file: "selector-without-a-schema.ts",
    rule: "Declaring a selector whose output has no Schema",
    by: "types",
    expect: "is not assignable to type 'Selector<",
  },
  {
    file: "ui-state-without-a-schema.ts",
    rule: "Declaring UI state without a Schema",
    by: "types",
    expect: "Expected 3 arguments, but got 2",
  },
  {
    file: "ui-state-written-from-a-stream.ts",
    rule: "Keeping UI state in sync with a store stream",
    by: "types",
    expect: "Type 'UiWrite' is missing",
  },
  {
    file: "boolean-child.tsx",
    rule: "Inline conditional text in a view",
    by: "types",
    expect: "is not assignable to type 'Children'",
  },
  {
    file: "jsx-map-in-hole.tsx",
    rule: "Mapping a list to JSX in a function that is not a view",
    by: "build",
    expect: "jsx-only-in-views",
  },
  {
    file: "jsx-ternary-in-hole.tsx",
    rule: "Choosing between JSX branches in a function that is not a view",
    by: "build",
    expect: "jsx-only-in-views",
  },
  {
    file: "jsx-inline-view-in-mapby.tsx",
    rule: "Passing mapBy a function that returns JSX",
    by: "build",
    expect: "jsx-only-in-views",
  },
  {
    file: "effect-run-in-view.tsx",
    rule: "Running an Effect from a view",
    by: "build",
    expect: "no-effect-run-in-views",
  },
]

const compilerOutput = async (): Promise<ReadonlyArray<string>> => {
  const child = Bun.spawn(["bun", "run", "typecheck:forbidden"], { cwd: root, stdout: "pipe" })
  const text = await new Response(child.stdout).text()
  const code = await child.exited
  const found = text.split("\n").filter((line) => line.includes("error TS"))
  if (found.length > 0) return found

  console.error(`The type checker found nothing in forbidden/, exit ${code}. It said: ${text}`)
  process.exit(1)
}

const typeErrors = (lines: ReadonlyArray<string>, file: string): ReadonlyArray<string> =>
  lines
    .filter((line) => line.startsWith(`forbidden/${file}(`))
    .map((line) => line.replace(" with 'exactOptionalPropertyTypes: true'.", "."))
    .map((line) =>
      line.replace(" Consider adding 'undefined' to the types of the target's properties.", ""),
    )

const buildErrors = (file: string, source: string): ReadonlyArray<string> =>
  check(`forbidden/${file}`, source).map(
    ({ line, column, rule, message }) =>
      `forbidden/${file}(${line},${column}): ${rule}: ${message}`,
  )

const prove = async (lines: ReadonlyArray<string>, expectation: Expectation): Promise<Proof> => {
  const source = await Bun.file(`${root}forbidden/${expectation.file}`).text()
  const errors =
    expectation.by === "types"
      ? typeErrors(lines, expectation.file)
      : buildErrors(expectation.file, source)

  return {
    ...expectation,
    source,
    errors,
    holds: errors.some((error) => error.includes(expectation.expect)),
  }
}

const lines = await compilerOutput()
const proofs = await Promise.all(expectations.map((expectation) => prove(lines, expectation)))
const broken = proofs.filter((proof) => !proof.holds)

await Bun.write(`${root}artifacts/proofs.json`, JSON.stringify(proofs, null, 2))

console.log(
  proofs.map((proof) => `${proof.holds ? "rejected" : "ACCEPTED"}  ${proof.file}`).join("\n"),
)

if (broken.length > 0) {
  console.error(`${broken.length} forbidden files were not rejected as expected`)
  process.exit(1)
}
