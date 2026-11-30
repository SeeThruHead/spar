import { Array, Effect, Option, Schema } from "effect"
import { Events, Handle, Props, UiState, View } from "spar"
import type { Action } from "spar"
import { along, focusAt } from "./roving.ts"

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

const isOwn = (event: KeyboardEvent): boolean => !["ArrowUp", "ArrowDown"].includes(event.key)

export const NavigationMenu = Effect.fn("NavigationMenu")(
  function* (props: {
    readonly label: string
    readonly entries: Array.NonEmptyReadonlyArray<NavEntry>
  }) {
    const open = yield* UiState.make("open", Schema.String, "")
    const handles = yield* Effect.forEach(props.entries, () => Handle.make)
    const close = UiState.set(open, "")
    const target = yield* along
    const go = (event: KeyboardEvent, index: number): Action =>
      Option.toArray(target(event.key, index, props.entries.length)).map((next) => [
        Events.cancel(event),
        close,
        focusAt(handles, next),
      ])
    const keyed = (event: KeyboardEvent, id: string, index: number): Action => {
      if (event.key === "ArrowDown") return [Events.cancel(event), UiState.set(open, id)]

      return isOwn(event) ? go(event, index) : []
    }

    yield* Events.onDocument("pointerdown", close)

    return {
      label: props.label,
      open: UiState.value(open),
      close,
      entries: Array.zip(props.entries, handles).map(([entry, handle], index) => ({
        ...entry,
        handle,
        onToggle: UiState.update(open, (now) => (now === entry.id ? "" : entry.id)),
        onKey: (event: KeyboardEvent) => keyed(event, entry.id, index),
        onLeave: (event: KeyboardEvent) =>
          event.key === "Escape" ? [close, Handle.focus(handle)] : [],
      })),
    }
  },
  Effect.map(
    View.of(({ label, open, close, entries }) => (
      <nav class="spar-nav" aria-label={label} onPointerdown={Events.stop([])}>
        <ul>
          {entries.map((entry) => (
            <li key={entry.id} onKeydown={entry.onLeave}>
              <button
                ref={entry.handle}
                type="button"
                class="spar-button spar-quiet"
                aria-expanded={open === entry.id}
                aria-controls={`${entry.id}-links`}
                onClick={entry.onToggle}
                onKeydown={entry.onKey}
              >
                {entry.title}
              </button>
              <ul id={`${entry.id}-links`} class="spar-nav-links" hidden={open !== entry.id}>
                {entry.links.map((link) => (
                  <li key={link.href} onClick={close}>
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
  Props.of({ label: Schema.String, entries: Schema.NonEmptyArray(NavEntry) }),
)
