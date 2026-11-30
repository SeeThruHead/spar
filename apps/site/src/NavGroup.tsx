import { Router, View } from "spar"
import type { Reactive } from "spar"
import { Effect } from "effect"
import { docRoute } from "./Shelves.ts"

type Entry = { readonly slug: string; readonly title: string }

export const NavGroup = Effect.fn("NavGroup")(
  function* ({
    title,
    entries,
    current,
  }: {
    readonly title: string
    readonly entries: ReadonlyArray<Entry>
    readonly current: Reactive.Reactive<string>
  }) {
    const router = yield* Router.Router

    return {
      title,
      current,
      links: entries.map((entry) => ({
        ...entry,
        link: router.link(docRoute, { slug: entry.slug }),
      })),
    }
  },
  Effect.map(
    View.of(({ title, links, current }) => (
      <section class="nav-group">
        <h2>{title}</h2>
        <ul>
          {links.map((entry) => (
            <li key={entry.slug}>
              <a
                href={entry.link.href}
                aria-current={current === entry.slug ? "page" : null}
                onClick={entry.link.onClick}
                onPointerenter={entry.link.onIntent}
                onFocus={entry.link.onIntent}
              >
                {entry.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    )),
  ),
)
