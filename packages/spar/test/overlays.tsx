import { Schema } from "effect"
import { Component, Overlay, Props } from "spar"

export const DialogView = Component.make(
  {
    title: Schema.String,
    close: Props.Handle,
    onClose: Props.Action,
    onConfirm: Props.Action,
    confirm: Props.Element,
  },
  function DialogView({ title, close, onClose, onConfirm, confirm }) {
    return (
      <div role="dialog" aria-modal="true" aria-label={title}>
        <button ref={close} onClick={onClose}>
          Close {title}
        </button>
        <button onClick={onConfirm}>Ask to confirm</button>
        {confirm}
      </div>
    )
  },
)

export const ConfirmView = Component.make(
  { onClose: Props.Action },
  function ConfirmView({ onClose }) {
    return (
      <div role="alertdialog" aria-modal="true" aria-label="Are you sure?">
        <button onClick={onClose}>Yes</button>
      </div>
    )
  },
)

export const EnteredView = Component.make(
  { field: Props.Handle, close: Props.Handle },
  function EnteredView({ field, close }) {
    return (
      <div role="dialog" aria-label="Entered">
        <button ref={close}>Close</button>
        <input ref={field} aria-label="Field" />
      </div>
    )
  },
)

export const OpeningView = Component.make(
  { onOpen: Props.Action, panel: Props.Element },
  function OpeningView({ onOpen, panel }) {
    return (
      <div>
        <button onClick={onOpen}>Open</button>
        {panel}
      </div>
    )
  },
)

export const MenuView = Component.make(
  { place: Overlay.Placement, onPick: Props.Action },
  function MenuView({ place, onPick }) {
    return (
      <ul role="menu" aria-label="More" style={place}>
        <li role="none">
          <button role="menuitem" onClick={onPick}>
            Rename
          </button>
        </li>
      </ul>
    )
  },
)

export const PageView = Component.make(
  {
    more: Props.Handle,
    onOpenDialog: Props.Action,
    onOpenMenu: Props.Action,
    dialog: Props.Element,
    menu: Props.Element,
  },
  function PageView({ more, onOpenDialog, onOpenMenu, dialog, menu }) {
    return (
      <main>
        <button onClick={onOpenDialog}>Open settings</button>
        <button ref={more} onClick={onOpenMenu}>
          More
        </button>
        <p>Somewhere else on the page</p>
        {dialog}
        {menu}
      </main>
    )
  },
)
