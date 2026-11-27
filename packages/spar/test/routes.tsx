import { Schema } from "effect"
import { Component, Props, Reactive, Router } from "spar"

export const ShellView = Component.make(
  {
    home: Router.Link,
    welcome: Router.Link,
    profile: Router.Link,
    main: Props.Handle,
    page: Props.Element,
  },
  function ShellView({ home, welcome, profile, main, page }) {
    return (
      <div>
        <nav aria-label="Main">
          <a href={home.href} onClick={home.onClick}>
            Home
          </a>
          <a href={welcome.href} onClick={welcome.onClick}>
            Welcome thread
          </a>
          <a href={profile.href} onClick={profile.onClick}>
            Settings
          </a>
        </nav>
        <main ref={main} tabIndex={-1}>
          {page}
        </main>
      </div>
    )
  },
)

export const HomeView = Component.make({}, function HomeView() {
  return <h1>Home</h1>
})

export const ThreadView = Component.make(
  { subject: Schema.String },
  function ThreadView({ subject }) {
    return <h1>{subject}</h1>
  },
)

export const ThreadLoadingView = Component.make(
  { id: Schema.String },
  function ThreadLoadingView({ id }) {
    return <p role="status">Loading thread {id}</p>
  },
)

const SearchProps = Schema.Struct({
  kind: Schema.Literals(["mail", "people"]),
  page: Schema.optional(Schema.Finite),
})

export const SearchView = Component.make(
  {
    kind: Schema.Literals(["mail", "people"]),
    page: Schema.optional(Schema.UndefinedOr(Schema.Finite)),
  },
  function SearchView({ kind, page }) {
    return (
      <h1>
        Searching {kind}, page {page ?? 1}
      </h1>
    )
  },
)

export const NotFoundView = Component.make(
  { path: Schema.String },
  function NotFoundView({ path }) {
    return <p role="alert">Nothing lives at {path}</p>
  },
)

export const SettingsView = Component.make(
  { profile: Router.Link, billing: Router.Link, section: Props.Element },
  function SettingsView({ profile, billing, section }) {
    return (
      <section aria-label="Settings">
        <h1>Settings</h1>
        <a href={profile.href} onClick={profile.onClick}>
          Profile
        </a>
        <a href={billing.href} onClick={billing.onClick}>
          Billing
        </a>
        {section}
      </section>
    )
  },
)

export const ProfileView = Component.make({}, function ProfileView() {
  return <h2>Profile</h2>
})

export const BillingView = Component.make({}, function BillingView() {
  return <h2>Billing</h2>
})

export const LiveSearchView = Component.make(
  { params: Props.Reactive(SearchProps) },
  function LiveSearchView({ params }) {
    return <h1>{Reactive.map(params, (now) => `Live ${now.kind}, page ${now.page ?? 1}`)}</h1>
  },
)
