import { describe, it } from "@effect/vitest"
import { Context, Effect, Layer, Option, Schema, pipe } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Component, Props, Query, Reactive, State, Store } from "spar"
import * as Testing from "spar/testing"

const Order = Schema.Struct({ id: Schema.Int })

const Post = Schema.Struct({ id: Schema.String, title: Schema.String })

const Page = Schema.Struct({ posts: Schema.Array(Post), nextCursor: Schema.NullOr(Schema.String) })

class ServerUnreachable extends Schema.TaggedError<
  ServerUnreachable,
  { readonly brand: unique symbol }
>()("ServerUnreachable", {}) {}

class Server extends Context.Service<
  Server,
  {
    readonly orders: (
      userId: number,
    ) => Effect.Effect<ReadonlyArray<typeof Order.Type>, ServerUnreachable>
    readonly posts: (after: string | null) => Effect.Effect<typeof Page.Type>
  }
>()("test/docs/Server") {}

const pages: Readonly<Record<string, typeof Page.Type>> = {
  start: { posts: [{ id: "p1", title: "First post" }], nextCursor: "c1" },
  c1: { posts: [{ id: "p2", title: "Second post" }], nextCursor: null },
}

const server = Layer.succeed(Server, {
  orders: (userId) => Effect.succeed(Array.from({ length: userId }, (_, id) => ({ id }))),
  posts: (after) => Effect.succeed(pages[after ?? "start"] ?? { posts: [], nextCursor: null }),
})

const People = Schema.Struct({ selectedId: Schema.Int })

class PeopleStore extends Store.Tag<PeopleStore>()("test/docs/People", {
  state: People,
  initialState: { selectedId: 3 },
  actions: {},
  selectors: {
    selectedId: Store.selector(Schema.Int, (state: typeof People.Type) => state.selectedId),
  },
}) {}

export class OrdersQuery extends Query.Tag<OrdersQuery>()("shop/Orders", {
  input: Schema.Int,
  success: Schema.Array(Order),
  failure: ServerUnreachable,
  load: (userId: number) => Effect.flatMap(Effect.service(Server), (found) => found.orders(userId)),
  staleAfter: "30 seconds",
}) {}

export const Orders = Component.make(
  { userId: Props.Reactive(Schema.Int) },
  function* Orders({ userId }) {
    return { orders: yield* OrdersQuery.ask(userId) }
  },
  (props) => (
    <p>
      {Reactive.map(props.orders.result, (result) =>
        AsyncResult.match(result, {
          onInitial: () => "Loading orders",
          onFailure: () => "The orders could not be loaded",
          onSuccess: ({ value, waiting }) => `${value.length} orders${waiting ? ", updating" : ""}`,
        }),
      )}
    </p>
  ),
)

export const Parent = Component.make(
  {},
  function* Parent() {
    const people = yield* PeopleStore

    return { selected: people.select.selectedId }
  },
  (props) => <Orders userId={props.selected} />,
)

export class PostsQuery extends Query.Tag<PostsQuery>()("blog/Posts", {
  input: Schema.Struct({ after: Schema.NullOr(Schema.String) }),
  success: Page,
  failure: Schema.Never,
  load: ({ after }: { readonly after: string | null }) =>
    Effect.flatMap(Effect.service(Server), (found) => found.posts(after)),
}) {}

const PostRow = Component.make({ post: Props.Reactive(Post) }, function PostRow({ post }) {
  return <li>{Reactive.map(post, (now) => now.title)}</li>
})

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

export const Feed = Component.make(
  {},
  function* Feed() {
    return yield* feed()
  },
  (props) => (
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
  ),
)

const layer = Layer.mergeAll(OrdersQuery.live, PostsQuery.live, PeopleStore.layer).pipe(
  Layer.provideMerge(server),
  Layer.provideMerge(State.layer),
)

describe("State and server data, as the docs show it", () => {
  it.live("a store's value passed down as a prop is the input of the child's query", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Parent)
      yield* Testing.findText("3 orders")
    }).pipe(Effect.provide(layer), Effect.scoped),
  )

  it.live("a list read a page at a time loads the next page and then says there is no more", () =>
    Effect.gen(function* () {
      yield* Testing.mount(Feed)
      yield* Testing.findText("First post")
      yield* Testing.click("button", "More")
      yield* Testing.findText("Second post")
      yield* Testing.gone("button", "More")
    }).pipe(Effect.provide(layer), Effect.scoped),
  )
})
