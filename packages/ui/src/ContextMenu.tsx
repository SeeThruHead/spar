import { Effect, Schema } from "effect"
import { Held, Props, View } from "spar"
import type { Element } from "spar"
import * as Headless from "./headless/ContextMenu.ts"
import { Entry, MenuList } from "./Menu.tsx"

export const ContextMenu = Effect.fn("ContextMenu")(
  function* (props: {
    readonly label: string
    readonly items: ReadonlyArray<Entry>
    readonly content: Element
    readonly open?: Held.Given<boolean>
  }) {
    const menu = yield* Headless.make({ label: props.label, open: props.open ?? null })

    return { label: props.label, items: props.items, content: props.content, menu, open: menu.open }
  },
  Effect.map(
    View.of((props) => (
      <div use={props.menu.area} class="spar-context">
        {props.content}
        <span use={props.menu.point} class="spar-context-anchor" />
        {props.open ? (
          <MenuList label={props.label} items={props.items} opener={props.menu} />
        ) : null}
      </div>
    )),
  ),
  Props.of({
    label: Schema.String,
    items: Schema.Array(Entry),
    content: Props.Element,
    open: Schema.optionalKey(Held.Given(Schema.Boolean)),
  }),
)
