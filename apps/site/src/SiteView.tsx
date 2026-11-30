import { Schema } from "effect"
import { Component, Markup, Props, Router } from "spar"

export const NavLinkView = Component.make(
  {
    title: Schema.String,
    link: Router.Link,
    current: Props.Reactive(Schema.NullOr(Schema.String)),
  },
  function NavLinkView({ title, link, current }) {
    return (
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
  },
)

export const NavGroupView = Component.make(
  { title: Schema.String, links: Props.Element },
  function NavGroupView({ title, links }) {
    return (
      <section class="nav-group">
        <h2>{title}</h2>
        <ul>{links}</ul>
      </section>
    )
  },
)

export const HeadingLinkView = Component.make(
  {
    text: Props.Reactive(Schema.String),
    href: Props.Reactive(Schema.String),
    depth: Props.Reactive(Schema.String),
  },
  function HeadingLinkView({ text, href, depth }) {
    return (
      <li data-depth={depth}>
        <a href={href}>{text}</a>
      </li>
    )
  },
)

export const HitView = Component.make(
  {
    title: Props.Reactive(Schema.String),
    heading: Props.Reactive(Schema.String),
    excerpt: Props.Reactive(Schema.String),
    href: Props.Reactive(Schema.String),
  },
  function HitView({ title, heading, excerpt, href }) {
    return (
      <li>
        <a href={href}>
          <strong>{heading}</strong>
          <span class="hit-page">{title}</span>
          <span class="hit-excerpt">{excerpt}</span>
        </a>
      </li>
    )
  },
)

export const DocView = Component.make(
  {
    groups: Schema.Array(Props.Element),
    body: Props.Reactive(Markup.Markup),
    headings: Props.Element,
    problem: Props.Reactive(Schema.String),
    busy: Props.Reactive(Schema.String),
    section: Props.Reactive(Schema.String),
    sectionsOpen: Props.Reactive(Schema.Boolean),
    sectionsSaid: Props.Reactive(Schema.String),
    onSections: Props.Action,
    onPicked: Props.Action,
    onLink: Props.Handler("click"),
  },
  function DocView(props) {
    return (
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
  },
)

export const HomeView = Component.make(
  {
    before: Props.Reactive(Markup.Markup),
    between: Props.Reactive(Markup.Markup),
    after: Props.Reactive(Markup.Markup),
    loads: Props.Element,
    store: Props.Element,
    ask: Props.Element,
    start: Router.Link,
    principles: Router.Link,
    onLink: Props.Handler("click"),
  },
  function HomeView({ before, between, after, loads, store, ask, start, principles, onLink }) {
    return (
      <main class="home">
        <header class="lead">
          <h1>Spar</h1>
          <p>
            A front-end framework built on Effect, for agents that write front-end code and the
            people who read it. Each design decision below is there to make one kind of bug
            impossible to write, or impossible to miss.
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
        {ask}
        <article class="prose" markup={before} onClick={onLink} />
        {loads}
        <article class="prose" markup={between} onClick={onLink} />
        {store}
        <article class="prose" markup={after} onClick={onLink} />
      </main>
    )
  },
)

export const MissingView = Component.make({ path: Schema.String }, function MissingView({ path }) {
  return (
    <main class="home">
      <h1>Nothing here</h1>
      <p role="alert">There is no page at {path}.</p>
    </main>
  )
})

export const SiteView = Component.make(
  {
    home: Router.Link,
    docs: Router.Link,
    errors: Router.Link,
    text: Props.State(Schema.String),
    onSearch: Props.Handler("input"),
    summary: Props.Reactive(Schema.String),
    searching: Props.Reactive(Schema.Boolean),
    hits: Props.Element,
    page: Props.Element,
  },
  function SiteView(props) {
    return (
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
  },
)
