import { Markup, Reactive, Router, UiState } from "spar"
import type { Action, Element, Handler } from "spar"

export const NavLinkView = ({
  title,
  link,
  current,
}: {
  readonly title: string
  readonly link: Router.Link
  readonly current: Reactive.Reactive<string | null>
}) => (
  <li>
    <a
      href={link.href}
      aria-current={current}
      onClick={link.onClick}
      onPointerenter={link.onIntent}
      onFocus={link.onIntent}
    >
      {title}
    </a>
  </li>
)

export const NavGroupView = ({
  title,
  links,
}: {
  readonly title: string
  readonly links: Element
}) => (
  <section class="nav-group">
    <h2>{title}</h2>
    <ul>{links}</ul>
  </section>
)

export const HeadingLinkView = ({
  text,
  href,
  depth,
}: {
  readonly text: Reactive.Reactive<string>
  readonly href: Reactive.Reactive<string>
  readonly depth: Reactive.Reactive<string>
}) => (
  <li data-depth={depth}>
    <a href={href}>{text}</a>
  </li>
)

export const HitView = ({
  title,
  heading,
  excerpt,
  href,
}: {
  readonly title: Reactive.Reactive<string>
  readonly heading: Reactive.Reactive<string>
  readonly excerpt: Reactive.Reactive<string>
  readonly href: Reactive.Reactive<string>
}) => (
  <li>
    <a href={href}>
      <strong>{heading}</strong>
      <span class="hit-page">{title}</span>
      <span class="hit-excerpt">{excerpt}</span>
    </a>
  </li>
)

export const DocView = (props: {
  readonly groups: ReadonlyArray<Element>
  readonly body: Reactive.Reactive<Markup.Markup>
  readonly headings: Element
  readonly problem: Reactive.Reactive<string>
  readonly busy: Reactive.Reactive<string>
  readonly section: Reactive.Reactive<string>
  readonly sectionsOpen: Reactive.Reactive<boolean>
  readonly sectionsSaid: Reactive.Reactive<string>
  readonly onSections: Action
  readonly onPicked: Action
  readonly onLink: Handler<HTMLElementEventMap["click"]>
}) => (
  <div class="doc">
    <nav class={{ "doc-nav": true, open: props.sectionsOpen }} aria-label="Documentation">
      <button
        type="button"
        class="doc-nav-bar"
        aria-expanded={props.sectionsSaid}
        onClick={props.onSections}
      >
        <span class="doc-nav-bar-label">Docs</span>
        <span class="doc-nav-bar-current">{props.section}</span>
      </button>
      <div class="doc-nav-groups" onClick={props.onPicked}>
        {props.groups}
      </div>
    </nav>
    <main class="doc-main" aria-busy={props.busy}>
      <p class="problem" role="alert">
        {props.problem}
      </p>
      <article class="prose" markup={props.body} onClick={props.onLink} />
    </main>
    <nav class="doc-toc" aria-label="On this page">
      <h2>On this page</h2>
      <ul>{props.headings}</ul>
    </nav>
  </div>
)

export const HomeView = ({
  before,
  between,
  after,
  loads,
  store,
  start,
  principles,
  onLink,
}: {
  readonly before: Reactive.Reactive<Markup.Markup>
  readonly between: Reactive.Reactive<Markup.Markup>
  readonly after: Reactive.Reactive<Markup.Markup>
  readonly loads: Element
  readonly store: Element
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
    <article class="prose" markup={before} onClick={onLink} />
    {loads}
    <article class="prose" markup={between} onClick={onLink} />
    {store}
    <article class="prose" markup={after} onClick={onLink} />
  </main>
)

export const MissingView = ({ path }: { readonly path: string }) => (
  <main class="home">
    <h1>Nothing here</h1>
    <p role="alert">There is no page at {path}.</p>
  </main>
)

export const SiteView = (props: {
  readonly home: Router.Link
  readonly docs: Router.Link
  readonly errors: Router.Link
  readonly text: UiState.UiState<string>
  readonly onSearch: Handler<HTMLElementEventMap["input"]>
  readonly summary: Reactive.Reactive<string>
  readonly searching: Reactive.Reactive<boolean>
  readonly hits: Element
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
        <div class={{ "search-panel": true, open: props.searching }}>
          <p role="status">{props.summary}</p>
          <ul>{props.hits}</ul>
        </div>
      </search>
    </header>
    {props.page}
  </div>
)
