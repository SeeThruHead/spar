import { Duration, Effect, pipe, Schema } from "effect"
import { Props, Reactive, UiState, View } from "spar"
import type { Element, Held } from "spar"
import { ContextMenu, Menu, Menubar, Popover, PreviewCard, Tooltip } from "../src/index.ts"
import { TextView } from "./KitView.tsx"
import * as Headless from "../src/headless/index.ts"

const PopoverPanel = pipe(
  Effect.fn("OwnPopoverPanel")(
    function* ({ popover }: { readonly popover: Headless.Popover.Popover }) {
      return { popup: yield* Headless.Popover.popup(popover, { label: "Sharing" }) }
    },
    Effect.map(({ popup }) => <section use={popup}>Anyone with the link</section>),
    Props.of({ popover: Headless.Popover.Popover }),
  ),
  View.portal,
)

export const OwnPopover = Effect.fn("OwnPopover")(
  function* () {
    const popover = yield* Headless.Popover.make({ open: null })

    return { popover, open: popover.open }
  },
  Effect.map(
    View.of((props) => (
      <p>
        <button use={props.popover.trigger}>Share</button>
        {props.open ? <PopoverPanel popover={props.popover} /> : null}
      </p>
    )),
  ),
)

const items = [
  { label: "Rename", onChoose: Effect.void },
  { label: "Delete", onChoose: Effect.void },
]

const MenuPanel = pipe(
  Effect.fn("OwnMenuPanel")(
    function* ({ menu }: { readonly menu: Headless.Menu.Menu }) {
      return yield* Headless.Menu.popup(menu, { label: "Actions", items })
    },
    Effect.map(
      View.of(({ part, rows }) => (
        <div use={part}>
          {rows.map((row) => (
            <a key={row.key} use={row.part}>
              {row.kind === "leaf" ? row.label : ""}
            </a>
          ))}
        </div>
      )),
    ),
    Props.of({ menu: Headless.Menu.Menu }),
  ),
  View.portal,
)

export const OwnMenu = Effect.fn("OwnMenu")(
  function* () {
    const menu = yield* Headless.Menu.make({ open: null })

    return { menu, open: menu.open }
  },
  Effect.map(
    View.of((props) => (
      <p>
        <button use={props.menu.trigger}>Actions</button>
        {props.open ? <MenuPanel menu={props.menu} /> : null}
      </p>
    )),
  ),
)

const DialogPanel = pipe(
  Effect.fn("OwnDialogPanel")(
    function* ({ dialog }: { readonly dialog: Headless.Dialog.Dialog }) {
      return yield* Headless.Dialog.popup({ id: "own", onClose: dialog.onClose })
    },
    Effect.map(
      View.of((popup) => (
        <div use={popup.backdrop} data-backdrop="yes">
          <article use={popup.part}>
            <h3 use={popup.title}>Rename</h3>
            <button use={popup.close}>Done</button>
          </article>
        </div>
      )),
    ),
    Props.of({ dialog: Headless.Dialog.Dialog }),
  ),
  View.portal,
)

export const OwnDialog = Effect.fn("OwnDialog")(
  function* (props: { readonly open: Held.Given<boolean> | null }) {
    const dialog = yield* Headless.Dialog.make(props)

    return { dialog, open: dialog.open }
  },
  Effect.map(
    View.of((props) => (
      <p>
        <button use={props.dialog.trigger}>Open</button>
        {props.open ? <DialogPanel dialog={props.dialog} /> : null}
      </p>
    )),
  ),
)

export type Allows = (next: string, reason: Held.Reason) => boolean

const hour = Duration.millis(1)

const menus = [
  { id: "file", title: "File", items },
  { id: "edit", title: "Edit", items },
] as const

export const Controlled = Effect.fn("Controlled")(
  function* ({ name, start, allows }: Started) {
    const value = yield* UiState.make("value", Schema.String, start)
    const asked = yield* UiState.make("asked", Schema.String, "")
    const onAsk = (next: string, reason: Held.Reason) => [
      UiState.update(asked, (now) => `${now}${next} ${reason}, `),
      allows(next, reason) ? UiState.set(value, next) : [],
    ]
    const flag = {
      value: UiState.value(value),
      onAsk,
    }
    const open: Held.Given<boolean> = {
      value: isOpen(flag.value),
      onAsk: (next, reason) => onAsk(String(next), reason),
    }

    return {
      name,
      open,
      flag,
      asked,
      content: TextView({ text: "Content" }),
      tip: yield* Tooltip.make("Help", name === "tooltip" ? open : null),
    }
  },
  Effect.map(
    View.of((props) => (
      <main>
        {props.name === "popover" ? (
          <Popover label="Sharing" text="Open" content={props.content} open={props.open} />
        ) : null}
        {props.name === "menu" ? (
          <Menu label="Actions" text="Open" items={items} open={props.open} />
        ) : null}
        {props.name === "context" ? (
          <ContextMenu label="Area" items={items} content={props.content} open={props.open} />
        ) : null}
        {props.name === "preview" ? (
          <PreviewCard
            text="Ada"
            href="/ada"
            content={props.content}
            openAfter={hour}
            closeAfter={hour}
            onClick={Effect.void}
            open={props.open}
          />
        ) : null}
        {props.name === "menubar" ? <Menubar label="Main" menus={menus} open={props.flag} /> : null}
        {props.name === "dialog" ? <OwnDialog open={props.open} /> : null}
        {props.name === "tooltip" ? <button use={props.tip.trigger}>Help</button> : null}
        {props.tip.bubble}
        <output aria-label="asked">{props.asked}</output>
      </main>
    )),
  ),
)

export type Started = {
  readonly name: string
  readonly start: string
  readonly allows: Allows
}

const isOpen = (value: Held.Given<string>["value"]): Held.Given<boolean>["value"] =>
  Reactive.map(value, (now) => now === "true")

export const PageView = ({ content }: { readonly content: Element }) => <div>{content}</div>
