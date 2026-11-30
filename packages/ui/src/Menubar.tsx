import { Effect, Schema } from "effect"
import type { Array } from "effect"
import { Held, Props, View } from "spar"
import * as Headless from "./headless/Menubar.ts"
import { MenuList } from "./Menu.tsx"

export const BarMenu = Headless.BarMenu

export type BarMenu = Headless.BarMenu

export const Menubar = Effect.fn("Menubar")(
  function* (props: {
    readonly label: string
    readonly menus: Array.NonEmptyReadonlyArray<BarMenu>
    readonly open?: Held.Given<string>
  }) {
    return yield* Headless.make({
      label: props.label,
      menus: props.menus,
      open: props.open ?? null,
    })
  },
  Effect.map(
    View.of(({ bar, open, menus }) => (
      <ul use={bar} class="spar-menubar">
        {menus.map((menu) => (
          <li key={menu.id} role="none">
            <button use={menu.trigger} class="spar-button spar-quiet">
              {menu.title}
            </button>
            {open === menu.id ? (
              <MenuList label={menu.title} items={menu.items} opener={menu.opener} />
            ) : null}
          </li>
        ))}
      </ul>
    )),
  ),
  Props.of({
    label: Schema.String,
    menus: Schema.NonEmptyArray(BarMenu),
    open: Schema.optionalKey(Held.Given(Schema.String)),
  }),
)
