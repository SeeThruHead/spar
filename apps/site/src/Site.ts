import { Events, Reactive, Router, UiState, View } from "spar"
import { Effect, Schema } from "effect"
import { groups } from "./nav.ts"
import { DocParams, PageQuery, SearchQuery, docRoute, home } from "./Shelves.ts"
import { DocView, HomeView, MissingView, SiteView, shownIn, wanted } from "./SiteView.tsx"

export const titleOf = (page: string | undefined): string =>
  page === undefined ? "Spar" : `${page} · Spar`

const DocPage = Effect.fn("DocPage")(
  function* ({ params }: { readonly params: Reactive.Reactive<typeof DocParams.Type> }) {
    const router = yield* Router.Router
    const page = yield* PageQuery.ask(Reactive.map(params, (now) => now.slug))
    const latest = Reactive.map(page.result, shownIn)
    const current = Reactive.map(params, (now) => now.slug)
    const sectionsOpen = yield* UiState.make("sections open", Schema.Boolean, false)

    yield* Events.title(Reactive.map(latest, (shown) => titleOf(shown?.title)))

    return {
      groups,
      current,
      page: page.result,
      sectionsOpen: UiState.value(sectionsOpen),
      onSections: UiState.update(sectionsOpen, (open) => !open),
      onPicked: UiState.set(sectionsOpen, false),
      onLink: router.followLinks,
    }
  },
  Effect.map(View.of(DocView)),
)

const Home = Effect.fn("Home")(
  function* () {
    const router = yield* Router.Router
    const page = yield* PageQuery.ask("home")

    yield* Events.title(Reactive.succeed(titleOf(undefined)))

    return {
      page: page.result,
      start: router.link(docRoute, { slug: "getting-started" }),
      principles: router.link(docRoute, { slug: "principles" }),
      onLink: router.followLinks,
    }
  },
  Effect.map(View.of(HomeView)),
)

export const Site = Effect.fn("Site")(
  function* () {
    const router = yield* Router.Router
    const text = yield* UiState.make("search", Schema.String, "")
    const hits = yield* SearchQuery.ask(Reactive.map(text, wanted))

    return {
      home: router.link(home, {}),
      docs: router.link(docRoute, { slug: "getting-started" }),
      errors: router.link(docRoute, { slug: "diagnostics" }),
      text,
      typed: UiState.value(text),
      onSearch: (event: InputEvent) =>
        UiState.set(text, event.target instanceof HTMLInputElement ? event.target.value : ""),
      hits: hits.result,
      page: yield* Router.outlet({
        routes: [Router.on(home, Home), Router.live(docRoute, DocPage)],
        otherwise: MissingView,
      }),
    }
  },
  Effect.map(View.of(SiteView)),
)
