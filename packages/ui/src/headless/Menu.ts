import { Array, Duration, Effect, FiberHandle, Option, Schema, Stream } from "effect"
import { Events, Handle, Held, Overlay, Part, Props, Reactive, UiState } from "spar"
import type { Action } from "spar"
import { Direction, facing, focusAt, target } from "../roving.ts"
import { opened } from "./disclosure.ts"
import type { Name, OpenOptions } from "./disclosure.ts"
import { Entry, Item } from "./menuEntries.ts"
import type { Leaf } from "./menuEntries.ts"
import { typeahead } from "./typeahead.ts"

export { Entry, Item }

export const Start = Schema.Literals(["first", "last", "menu"])

export type Start = typeof Start.Type

export const Opener = Schema.Struct({
  anchor: Props.Handle,
  onClose: Props.Callback(Held.Reason),
  onAcross: Schema.NullOr(Props.Callback(Schema.Int)),
  side: Schema.Literals(["below", "beside"]),
  focuses: Props.Reactive(Schema.Boolean),
  startsAt: Props.Reactive(Start),
  onStay: Props.Action,
})

export type Opener = typeof Opener.Type

export const Menu = Schema.Struct({
  ...Opener.fields,
  open: Props.Reactive(Schema.Boolean),
  trigger: Part.Part,
})

export type Menu = typeof Menu.Type

export const below = {
  side: "below",
  focuses: Reactive.succeed(true),
  startsAt: Reactive.succeed<Start>("first"),
  onStay: Effect.void,
} as const

const opensAt: Readonly<Record<string, Start>> = { ArrowDown: "first", ArrowUp: "last" }

export const make = Effect.fnUntraced(function* (options: OpenOptions) {
  const { held, anchor, state, onClose, onToggle } = yield* opened(options)
  const startsAt = yield* UiState.make("startsAt", Start, "menu")
  const keyed = (event: KeyboardEvent): Action =>
    Option.match(Option.fromUndefinedOr(opensAt[event.key]), {
      onNone: () => [],
      onSome: (end) => [Events.cancel(event), UiState.set(startsAt, end), held.ask(true, "key")],
    })

  return {
    ...below,
    startsAt: UiState.value(startsAt),
    open: held.value,
    anchor,
    onAcross: null,
    trigger: Part.make({
      ref: anchor,
      type: "button",
      "aria-haspopup": "menu",
      "aria-expanded": held.value,
      "data-state": state,
      onClick: [UiState.set(startsAt, "menu"), onToggle],
      onKeydown: keyed,
    }),
    onClose,
  }
})

export const SubRow = Schema.Struct({
  kind: Schema.Literal("menu"),
  key: Schema.String,
  label: Schema.String,
  part: Part.Part,
  items: Schema.Array(Entry),
  open: Held.Given(Schema.Boolean),
  focuses: Props.Reactive(Schema.Boolean),
  onEnter: Props.Action,
  onStay: Props.Action,
})

export type SubRow = typeof SubRow.Type

export type LeafRow = {
  readonly kind: "leaf"
  readonly key: string
  readonly label: string
  readonly isLink: boolean
  readonly part: Part.Part
}

export type GroupRow = {
  readonly kind: "group"
  readonly key: string
  readonly label: string
  readonly part: Part.Part
  readonly leaves: ReadonlyArray<LeafRow>
}

export type SeparatorRow = {
  readonly kind: "separator"
  readonly key: string
  readonly part: Part.Part
}

export type Row = LeafRow | GroupRow | SeparatorRow | SubRow

type Stop = { readonly key: string; readonly label: string }

const stopsOf = (entry: Entry, key: string): ReadonlyArray<Stop> => {
  if (entry.kind === "separator") return []
  if (entry.kind === "group")
    return entry.items.map(({ label }, index) => ({ key: `${key}-${index}`, label }))
  if (entry.kind === "radios")
    return entry.choices.map(({ label }, index) => ({ key: `${key}-${index}`, label }))

  return [{ key, label: entry.label }]
}

const across: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 }

const sideways = (onAcross: Opener["onAcross"], key: string): Option.Option<Action> =>
  Option.flatMap(Option.fromNullOr(onAcross), (move) =>
    Option.map(Option.fromUndefinedOr(across[key]), move),
  )

const hovering = Duration.millis(120)

const steps: ReadonlySet<string> = new Set(["ArrowDown", "ArrowUp", "Home", "End"])

const entering: Readonly<Record<string, "first" | "last">> = {
  ArrowDown: "first",
  Home: "first",
  ArrowUp: "last",
  End: "last",
}

const endOf = (
  end: "first" | "last",
  handles: ReadonlyArray<Handle.Handle>,
): ReadonlyArray<Handle.Handle> =>
  end === "last" ? Array.takeRight(handles, 1) : Array.take(handles, 1)

const startOf = (
  start: Start,
  root: Handle.Handle,
  handles: ReadonlyArray<Handle.Handle>,
): ReadonlyArray<Handle.Handle> => (start === "menu" ? [root] : endOf(start, handles))

export const popup = Effect.fnUntraced(function* (
  opener: Opener,
  options: { readonly label: Name; readonly items: ReadonlyArray<Entry> },
) {
  const direction = yield* Direction
  const stops = options.items.flatMap((entry, index) => stopsOf(entry, String(index)))
  const handles = yield* Effect.forEach(stops, () => Handle.make)
  const place = yield* Overlay.position(opener.anchor, opener.side)
  const sub = yield* UiState.make("sub", Schema.String, "")
  const byHover = yield* UiState.make("byHover", Schema.Boolean, false)
  const waiting = yield* FiberHandle.make<void>()
  const typed = yield* typeahead(
    stops.map(({ label }) => label),
    (index) => focusAt(handles, index),
  )
  const root = yield* Handle.make
  const takesFocus = yield* opener.focuses.get
  const start = yield* opener.startsAt.get
  const starting = startOf(start, root, handles)

  yield* Overlay.dismissable({ onDismiss: opener.onClose, anchor: opener.anchor })
  yield* takesFocus
    ? Effect.forEach(starting, Overlay.initialFocus)
    : Effect.forkScoped(
        opener.focuses.changes.pipe(
          Stream.filter((does) => does),
          Stream.take(1),
          Stream.runForEach(() => Effect.forEach(starting, Handle.focus)),
        ),
      )

  const showing = Effect.fnUntraced(function* (key: string) {
    yield* Effect.sleep(hovering)
    yield* UiState.set(byHover, true)
    yield* UiState.set(sub, key)
  })
  const hovered = (handle: Handle.Handle, key: string): Action => [
    Handle.focusInPlace(handle),
    Effect.asVoid(FiberHandle.run(waiting, showing(key))),
  ]
  const keyed = (event: KeyboardEvent, index: number, hasSub: boolean): Action => {
    if (event.key === "Tab") return opener.onClose("key")

    const key = facing(direction, event.key)
    if (hasSub && key === "ArrowRight") return []

    return Option.getOrElse(sideways(opener.onAcross, key), () =>
      steps.has(key)
        ? Option.toArray(target(key, index, handles.length)).map((next) => [
            Events.cancel(event),
            focusAt(handles, next),
          ])
        : typed(event, index),
    )
  }
  const keyedOnMenu = (event: KeyboardEvent): Action => {
    if (event.target !== event.currentTarget) return []
    if (event.key === "Tab") return opener.onClose("key")

    return Option.match(Option.fromUndefinedOr(entering[event.key]), {
      onNone: () => typed(event, -1),
      onSome: (end) => [Events.cancel(event), endOf(end, handles).map(Handle.focus)],
    })
  }
  const stopAt = (key: string, hasSub: boolean) => {
    const index = stops.findIndex((stop) => stop.key === key)

    return Array.take(Array.drop(handles, index), 1).map((handle) => ({
      ref: handle,
      tabIndex: -1,
      onPointerenter: hovered(handle, hasSub ? key : ""),
      onKeydown: (event: KeyboardEvent) => keyed(event, index, hasSub),
    }))[0]
  }
  const chosen = (action: Action): Action => [action, opener.onClose("choose")]
  const leafAt = (leaf: Leaf, key: string): LeafRow => {
    const stop = stopAt(key, false)
    const row = { kind: "leaf", key, label: leaf.label } as const
    if (leaf.kind === "link") {
      return {
        ...row,
        isLink: true,
        part: Part.make({
          ...stop,
          role: "menuitem",
          href: leaf.href,
          onClick: leaf.onClick,
        }),
      }
    }

    const isOff = leaf.disabled === true
    const shared = {
      ...stop,
      type: "button",
      "aria-disabled": isOff ? true : null,
      "data-disabled": isOff ? "" : null,
    }
    if (leaf.kind === "check") {
      return {
        ...row,
        isLink: false,
        part: Part.make({
          ...shared,
          role: "menuitemcheckbox",
          "aria-checked": leaf.checked,
          onClick: isOff ? [] : leaf.onChoose,
        }),
      }
    }

    return {
      ...row,
      isLink: false,
      part: Part.make({
        ...shared,
        role: "menuitem",
        onClick: isOff ? [] : chosen(leaf.onChoose),
      }),
    }
  }
  const rowAt = (entry: Entry, index: number): Row => {
    const key = String(index)
    if (entry.kind === "separator")
      return { kind: "separator", key, part: Part.make({ role: "separator" }) }
    if (entry.kind === "group") {
      return {
        kind: "group",
        key,
        label: entry.label,
        part: Part.make({ role: "group", "aria-label": entry.label }),
        leaves: entry.items.map((leaf, at) => leafAt(leaf, `${key}-${at}`)),
      }
    }
    if (entry.kind === "radios") {
      return {
        kind: "group",
        key,
        label: entry.label,
        part: Part.make({ role: "group", "aria-label": entry.label }),
        leaves: entry.choices.map((choice, at) => ({
          kind: "leaf",
          key: `${key}-${at}`,
          label: choice.label,
          isLink: false,
          part: Part.make({
            ...stopAt(`${key}-${at}`, false),
            type: "button",
            role: "menuitemradio",
            "aria-checked": Reactive.map(entry.value, (now) => now === choice.value),
            onClick: entry.onChange(choice.value),
          }),
        })),
      }
    }
    if (entry.kind === "menu") {
      return {
        kind: "menu",
        key,
        label: entry.label,
        items: entry.items,
        part: Part.make({ ...stopAt(key, true), type: "button", role: "menuitem" }),
        open: {
          value: Reactive.map(sub, (now) => now === key),
          onAsk: (next) => UiState.set(sub, next ? key : ""),
        },
        focuses: Reactive.map(byHover, (is) => !is),
        onEnter: [FiberHandle.clear(waiting), UiState.set(byHover, false)],
        onStay: FiberHandle.clear(waiting),
      }
    }

    return leafAt(entry, key)
  }

  return {
    part: Part.make({
      ref: root,
      tabIndex: -1,
      onKeydown: keyedOnMenu,
      role: "menu",
      "aria-label": options.label,
      "data-state": "open",
      style: place,
      onPointerenter: opener.onStay,
    }),
    rows: options.items.map(rowAt),
  }
})

const closesAll: ReadonlySet<Held.Reason> = new Set(["choose", "key"])

export const submenu = Effect.fnUntraced(function* (parent: Opener, row: SubRow) {
  const direction = yield* Direction
  const held = yield* Held.make("open", Schema.Boolean, false, row.open)
  const anchor = yield* Handle.make
  const back = Handle.focus(anchor)
  const onClose = (reason: Held.Reason): Action => {
    if (closesAll.has(reason)) return [held.ask(false, reason), parent.onClose(reason)]

    return [held.ask(false, reason), reason === "escape" ? back : []]
  }
  const onAcross = (by: number): Action => {
    if (by < 0) return [held.ask(false, "key"), back]

    return parent.onAcross === null ? [] : parent.onAcross(by)
  }
  const onOpen = (reason: Held.Reason): Action => [row.onEnter, held.ask(true, reason)]
  const opener: Opener = {
    anchor,
    onClose,
    onAcross,
    side: "beside",
    focuses: row.focuses,
    startsAt: below.startsAt,
    onStay: row.onStay,
  }

  return {
    open: held.value,
    opener,
    trigger: Part.make({
      ref: anchor,
      "aria-haspopup": "menu",
      "aria-expanded": held.value,
      onClick: onOpen("press"),
      onKeydown: (event) =>
        facing(direction, event.key) === "ArrowRight" ? [Events.cancel(event), onOpen("key")] : [],
    }),
  }
})
