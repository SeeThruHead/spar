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

## Things that will feel different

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
