import { Effect, Schema } from "effect"
import type { Array } from "effect"
import { Held, Props, View } from "spar"
import * as Headless from "./headless/NavigationMenu.ts"

export const NavLink = Schema.Struct({
  title: Schema.String,
  href: Schema.String,
  onClick: Props.Handler("click"),
})

export type NavLink = typeof NavLink.Type

export const NavEntry = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  links: Schema.NonEmptyArray(NavLink),
})

export type NavEntry = typeof NavEntry.Type

export const NavigationMenu = Effect.fn("NavigationMenu")(
  function* (props: {
    readonly label: string
    readonly entries: Array.NonEmptyReadonlyArray<NavEntry>
    readonly open?: Held.Given<string>
  }) {
    return yield* Headless.make({
      label: props.label,
      entries: props.entries,
      open: props.open ?? null,
    })
  },
  Effect.map(
    View.of((props) => (
      <nav use={props.nav} class="spar-nav">
        <ul>
          {props.entries.map((entry) => (
            <li key={entry.id} use={entry.item}>
              <button use={entry.trigger} class="spar-button spar-quiet">
                {entry.title}
              </button>
              <ul use={entry.panel} class="spar-nav-links">
                {entry.links.map((link) => (
                  <li key={link.href} use={props.link}>
                    <a href={link.href} onClick={link.onClick}>
                      {link.title}
                    </a>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </nav>
    )),
  ),
  Props.of({
    label: Schema.String,
    entries: Schema.NonEmptyArray(NavEntry),
    open: Schema.optionalKey(Held.Given(Schema.String)),
  }),
)
