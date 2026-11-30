import { Schema } from "effect"
import { Props } from "spar"
import { Choice } from "./Choice.ts"

const disabled = Schema.optionalKey(Schema.Boolean)

export const Item = Schema.Struct({
  label: Schema.String,
  onChoose: Props.Action,
  disabled,
  kind: Schema.optionalKey(Schema.Literal("item")),
})

export type Item = typeof Item.Type

export const Check = Schema.Struct({
  kind: Schema.Literal("check"),
  label: Schema.String,
  checked: Props.Reactive(Schema.Boolean),
  onChoose: Props.Action,
  disabled,
})

export const Link = Schema.Struct({
  kind: Schema.Literal("link"),
  label: Schema.String,
  href: Schema.String,
  onClick: Props.Handler("click"),
})

export const Leaf = Schema.Union([Item, Check, Link])

export type Leaf = typeof Leaf.Type

export const Radios = Schema.Struct({
  kind: Schema.Literal("radios"),
  label: Schema.String,
  choices: Schema.Array(Choice),
  value: Props.Reactive(Schema.String),
  onChange: Props.Callback(Schema.String),
})

export const Group = Schema.Struct({
  kind: Schema.Literal("group"),
  label: Schema.String,
  items: Schema.Array(Leaf),
})

export const Separator = Schema.Struct({ kind: Schema.Literal("separator") })

export type Submenu = {
  readonly kind: "menu"
  readonly label: string
  readonly items: ReadonlyArray<Entry>
}

export type Entry = Leaf | typeof Radios.Type | typeof Group.Type | typeof Separator.Type | Submenu

export const Submenu: Schema.Codec<Submenu, unknown> = Schema.Struct({
  kind: Schema.Literal("menu"),
  label: Schema.String,
  items: Schema.Array(Schema.suspend((): Schema.Codec<Entry, unknown> => Entry)),
})

export const Entry: Schema.Codec<Entry, unknown> = Schema.Union([
  Item,
  Check,
  Link,
  Radios,
  Group,
  Separator,
  Submenu,
])
