import { Effect, pipe, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Reactive } from "spar"
import * as Headless from "./headless/Menu.ts"

export const Item = Headless.Item

export type Item = Headless.Item

export const Entry = Headless.Entry

export type Entry = Headless.Entry

const LeafItem = (props: { readonly row: Headless.LeafRow }) =>
  props.row.isLink ? (
    <a use={props.row.part}>{props.row.label}</a>
  ) : (
    <button use={props.row.part}>{props.row.label}</button>
  )

const GroupItem = (props: { readonly row: Headless.GroupRow }) => (
  <div class="spar-menu-section">
    <span class="spar-menu-label" aria-hidden="true">
      {props.row.label}
    </span>
    <ul use={props.row.part} class="spar-menu-group">
      {props.row.leaves.map((leaf) => (
        <li key={leaf.key} role="none">
          <LeafItem row={leaf} />
        </li>
      ))}
    </ul>
  </div>
)

type Subs = { readonly row: Headless.SubRow; readonly parent: Headless.Opener }

const SubmenuItem = Effect.fn("SubmenuItem")(
  function* ({ row, parent }: Subs) {
    const { open, opener, trigger } = yield* Headless.submenu(parent, row)

    return { row, open, opener, trigger }
  },
  Effect.map(
    View.of((props) => (
      <div class="spar-menu-section">
        <button use={[props.row.part, props.trigger]} class="spar-menu-sub">
          {props.row.label}
        </button>
        {props.open ? (
          <MenuList label={props.row.label} items={props.row.items} opener={props.opener} />
        ) : null}
      </div>
    )),
  ),
  Props.of({ row: Headless.SubRow, parent: Headless.Opener }),
)

export const MenuList = pipe(
  Effect.fn("MenuList")(
    function* (props: {
      readonly label: string
      readonly items: ReadonlyArray<Entry>
      readonly opener: Headless.Opener
    }) {
      const menu = yield* Headless.popup(props.opener, {
        label: props.label,
        items: props.items,
      })

      return { ...menu, opener: props.opener }
    },
    Effect.map(
      View.of(({ part, rows, opener }) => (
        <ul use={part} class="spar-menu">
          {rows.map((row) => (
            <li key={row.key} role="none">
              {row.kind === "menu" ? <SubmenuItem row={row} parent={opener} /> : null}
              {row.kind === "group" ? <GroupItem row={row} /> : null}
              {row.kind === "leaf" ? <LeafItem row={row} /> : null}
              {row.kind === "separator" ? <div use={row.part} class="spar-menu-separator" /> : null}
            </li>
          ))}
        </ul>
      )),
    ),
    Props.of({
      label: Schema.String,
      items: Schema.Array(Entry),
      opener: Headless.Opener,
    }),
  ),
  View.portal,
)

export const Menu = Effect.fn("Menu")(
  function* (props: {
    readonly label: string
    readonly text: string | Reactive.Reactive<string>
    readonly items: ReadonlyArray<Entry>
    readonly open?: Held.Given<boolean>
  }) {
    const menu = yield* Headless.make({ open: props.open ?? null })

    return { label: props.label, text: props.text, items: props.items, menu, open: menu.open }
  },
  Effect.map(
    View.of((props) => (
      <span class="spar-menu-anchor">
        <button use={props.menu.trigger} class="spar-button spar-quiet" aria-label={props.label}>
          {props.text}
        </button>
        {props.open ? (
          <MenuList label={props.label} items={props.items} opener={props.menu} />
        ) : null}
      </span>
    )),
  ),
  Props.of({
    label: Schema.String,
    text: Schema.Union([Schema.String, Props.Reactive(Schema.String)]),
    items: Schema.Array(Entry),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
