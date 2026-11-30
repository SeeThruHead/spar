import { Effect, pipe, Schema } from "effect"
import { Held, Props, View } from "spar"
import * as Headless from "./headless/Menu.ts"

export const Item = Headless.Item

export type Item = Headless.Item

export const MenuList = pipe(
  Effect.fn("MenuList")(
    function* (props: {
      readonly label: string
      readonly items: ReadonlyArray<Item>
      readonly opener: Headless.Opener
    }) {
      return yield* Headless.popup(props.opener, { label: props.label, items: props.items })
    },
    Effect.map(
      View.of(({ part, items }) => (
        <ul use={part} class="spar-menu">
          {items.map((item) => (
            <li key={item.index} role="none">
              <button use={item.part}>{item.label}</button>
            </li>
          ))}
        </ul>
      )),
    ),
    Props.of({
      label: Schema.String,
      items: Schema.Array(Item),
      opener: Headless.Opener,
    }),
  ),
  View.portal,
)

export const Menu = Effect.fn("Menu")(
  function* (props: {
    readonly label: string
    readonly text: string
    readonly items: ReadonlyArray<Item>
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
    text: Schema.String,
    items: Schema.Array(Item),
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
