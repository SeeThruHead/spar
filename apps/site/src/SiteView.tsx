import { Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Markup, Router, UiState, View } from "spar"
import type { Action, Element, Handler } from "spar"
import type { Hit, Page } from "./api.ts"
import { Loads } from "./Loads.tsx"
import { entries as pages } from "./nav.ts"
import type { groups } from "./nav.ts"
import { NavGroup } from "./NavGroup.tsx"
import { StoreDemo } from "./StoreDemo.tsx"

export const shownIn = <A, E>(result: AsyncResult.AsyncResult<A, E>): A | null =>
  Option.getOrNull(AsyncResult.value(result))

const statusIn = <A, E>(result: AsyncResult.AsyncResult<A, E>): string =>
  result.waiting
    ? "loading"
    : AsyncResult.match(result, {
        onInitial: () => "waiting",
        onFailure: () => "failed",
        onSuccess: () => "loaded",
      })

type Asked<A> = AsyncResult.AsyncResult<A, unknown>

const sectionTitle = (slug: string): string =>
  pages.find((entry) => entry.slug === slug)?.title ?? slug

const bodyOf = (page: Asked<Page>): Markup.Markup => Markup.trusted(shownIn(page)?.html ?? "")

const headingsOf = (page: Asked<Page>) => shownIn(page)?.headings ?? []

const said = (page: Asked<Page>, slug: string): string =>
  statusIn(page) === "failed" ? `There is no page called ${slug}.` : ""

export const DocView = (props: {
  readonly groups: typeof groups
  readonly current: string
  readonly page: Asked<Page>
  readonly sectionsOpen: boolean
  readonly onSections: Action
  readonly onPicked: Action
  readonly onLink: Handler<HTMLElementEventMap["click"]>
}) => (
  <div class="doc">
    <nav class={{ "doc-nav": true, open: props.sectionsOpen }} aria-label="Documentation">
      <button
        type="button"
        class="doc-nav-bar"
        aria-expanded={props.sectionsOpen}
        onClick={props.onSections}
      >
        <span class="doc-nav-bar-label">Docs</span>
        <span class="doc-nav-bar-current">{sectionTitle(props.current)}</span>
      </button>
      <div class="doc-nav-groups" onClick={props.onPicked}>
        {props.groups.map((group) => (
          <NavGroup
            key={group.title}
            title={group.title}
            entries={group.entries}
            current={View.live(props.current)}
          />
        ))}
      </div>
    </nav>
    <main class="doc-main" aria-busy={props.page.waiting}>
      <p class="problem" role="alert">
        {said(props.page, props.current)}
      </p>
      <article class="prose" markup={bodyOf(props.page)} onClick={props.onLink} />
    </main>
    <nav class="doc-toc" aria-label="On this page">
      <h2>On this page</h2>
      <ul>
        {headingsOf(props.page).map((heading) => (
          <li key={heading.id} data-depth={heading.level}>
            <a href={`#${heading.id}`}>{heading.text}</a>
          </li>
        ))}
      </ul>
    </nav>
  </div>
)

const demo = /<p>\[\[demo:[a-z]+\]\]<\/p>/

const partOf = (page: Asked<Page>, index: number): Markup.Markup =>
  Markup.trusted((shownIn(page)?.html ?? "").split(demo)[index] ?? "")

export const HomeView = ({
  page,
  start,
  principles,
  onLink,
}: {
  readonly page: Asked<Page>
  readonly start: Router.Link
  readonly principles: Router.Link
  readonly onLink: Handler<HTMLElementEventMap["click"]>
}) => (
  <main class="home">
    <header class="lead">
      <h1>Spar</h1>
      <p>
        A front-end framework built on Effect, for agents that write front-end code and the people
        who read it. Each design decision below is there to make one kind of bug impossible to
        write, or impossible to miss.
      </p>
      <p class="lead-links">
        <a
          class="spar-button spar-primary"
          href={start.href}
          onClick={start.onClick}
          onPointerenter={start.onIntent}
          onFocus={start.onIntent}
        >
          Getting started
        </a>
        <a
          class="spar-button"
          href={principles.href}
          onClick={principles.onClick}
          onPointerenter={principles.onIntent}
          onFocus={principles.onIntent}
        >
          The principles
        </a>
        <a class="spar-button spar-quiet" href="/llms.txt">
          llms.txt
        </a>
      </p>
    </header>
    <figure class="promo">
      <video
        controls
        preload="none"
        poster="/spar-promo.jpg"
        src="/spar-promo.mp4"
        aria-label="Spar in under two minutes"
      />
      <figcaption>Spar in under two minutes (1:48, with sound).</figcaption>
    </figure>
    <article class="prose" markup={partOf(page, 0)} onClick={onLink} />
    <Loads />
    <article class="prose" markup={partOf(page, 1)} onClick={onLink} />
    <StoreDemo />
    <article class="prose" markup={partOf(page, 2)} onClick={onLink} />
  </main>
)

export const MissingView = ({ path }: { readonly path: string }) => (
  <main class="home">
    <h1>Nothing here</h1>
    <p role="alert">There is no page at {path}.</p>
  </main>
)

export const wanted = (text: string): Option.Option<string> =>
  text.trim().length < 2 ? Option.none() : Option.some(text.trim())

const summaryOf = (status: string, found: number): string => {
  if (status === "waiting") return ""
  if (status === "loading") return "Searching"
  if (found === 0) return "Nothing matches"

  return found === 1 ? "1 place" : `${found} places`
}

const foundIn = (hits: Asked<ReadonlyArray<Hit>>): ReadonlyArray<Hit> => shownIn(hits) ?? []

export const SiteView = (props: {
  readonly home: Router.Link
  readonly docs: Router.Link
  readonly errors: Router.Link
  readonly text: UiState.UiState<string>
  readonly onSearch: Handler<HTMLElementEventMap["input"]>
  readonly typed: string
  readonly hits: Asked<ReadonlyArray<Hit>>
  readonly page: Element
}) => (
  <div class="site">
    <p class="stage" role="note">
      Pre-beta, under heavy active development: the API changes often and nothing here is stable
      yet.
    </p>
    <header class="topbar">
      <a
        class="brand"
        href={props.home.href}
        onClick={props.home.onClick}
        onPointerenter={props.home.onIntent}
        onFocus={props.home.onIntent}
      >
        Spar
      </a>
      <nav class="top-links" aria-label="Site">
        <a
          href={props.docs.href}
          onClick={props.docs.onClick}
          onPointerenter={props.docs.onIntent}
          onFocus={props.docs.onIntent}
        >
          Docs
        </a>
        <a
          href={props.errors.href}
          onClick={props.errors.onClick}
          onPointerenter={props.errors.onIntent}
          onFocus={props.errors.onIntent}
        >
          Error codes
        </a>
        <a href="/devtools/toggle">Devtools on or off</a>
      </nav>
      <search class="search">
        <label>
          <span class="search-label">Search the docs</span>
          <input
            type="search"
            placeholder="Search the docs"
            value={props.text}
            onInput={props.onSearch}
          />
        </label>
        <div class={{ "search-panel": true, open: Option.isSome(wanted(props.typed)) }}>
          <p role="status">{summaryOf(statusIn(props.hits), foundIn(props.hits).length)}</p>
          <ul>
            {foundIn(props.hits).map((hit) => (
              <li key={`${hit.slug}#${hit.anchor}`}>
                <a href={`/docs/${hit.slug}#${hit.anchor}`}>
                  <strong>{hit.heading}</strong>
                  <span class="hit-page">{hit.title}</span>
                  <span class="hit-excerpt">{hit.excerpt}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </search>
    </header>
    {props.page}
  </div>
)
