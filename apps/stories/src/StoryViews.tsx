import { Schema } from "effect"
import { Component, Events, Form, Props, Router } from "spar"
import { Button, Checkbox, Slider, SubmitButton, Switch, TextField } from "@spar/ui"
import { Tooltip } from "@spar/ui"

export const LinkView = Component.make(
  { title: Schema.String, link: Router.Link },
  function LinkView({ title, link }) {
    return (
      <li>
        <a href={link.href} onClick={link.onClick}>
          {title}
        </a>
      </li>
    )
  },
)

export const ShellView = Component.make(
  {
    links: Schema.Array(Props.Element),
    main: Props.Handle,
    page: Props.Element,
    toasts: Props.Element,
  },
  function ShellView({ links, main, page, toasts }) {
    return (
      <div class="stories">
        <nav aria-label="Components">
          <ul>{links}</ul>
        </nav>
        <main ref={main} tabIndex={-1}>
          {page}
        </main>
        {toasts}
      </div>
    )
  },
)

export const WelcomeView = Component.make({}, function WelcomeView() {
  return (
    <section>
      <h1>Spar components</h1>
      <p>Pick a component from the list. Each page is a small working example.</p>
    </section>
  )
})

export const MissingView = Component.make({ path: Schema.String }, function MissingView({ path }) {
  return (
    <section>
      <h1>Nothing here</h1>
      <p role="alert">There is no page at {path}.</p>
    </section>
  )
})

export const ControlsView = Component.make(
  {
    name: Form.Field(Schema.String),
    plan: Props.Element,
    news: Form.Field(Schema.Boolean),
    busy: Props.Reactive(Schema.Boolean),
    compact: Props.Reactive(Schema.Boolean),
    idle: Props.Reactive(Schema.Boolean),
    saved: Props.Reactive(Schema.String),
    onSubmit: Props.Action,
    onToggleCompact: Props.Action,
    onReset: Props.Action,
  },
  function ControlsView(props) {
    return (
      <section>
        <h1>Form controls</h1>
        <form aria-label="Profile" onSubmit={Events.prevent(props.onSubmit)}>
          <TextField
            id="name"
            label="Name"
            hint="As it should appear"
            type="text"
            field={props.name}
          />
          {props.plan}
          <Checkbox id="news" label="Send me news" field={props.news} />
          <SubmitButton label="Save profile" busy={props.busy} />
          <Button label="Start over" tone="quiet" disabled={props.idle} onPress={props.onReset} />
        </form>
        <Switch label="Compact layout" on={props.compact} onToggle={props.onToggleCompact} />
        <p>
          Last saved: <output aria-label="Last saved">{props.saved}</output>
        </p>
      </section>
    )
  },
)

export const TextView = Component.make({ text: Schema.String }, function TextView({ text }) {
  return <p>{text}</p>
})

export const TabsStoryView = Component.make(
  { tabs: Props.Element },
  function TabsStoryView({ tabs }) {
    return (
      <section>
        <h1>Tabs</h1>
        {tabs}
      </section>
    )
  },
)

export const MenuStoryView = Component.make(
  { menu: Props.Element, chosen: Props.Reactive(Schema.String) },
  function MenuStoryView({ menu, chosen }) {
    return (
      <section>
        <h1>Menu</h1>
        {menu}
        <p>
          Last choice: <output aria-label="Last choice">{chosen}</output>
        </p>
      </section>
    )
  },
)

export const DialogStoryView = Component.make(
  { idle: Props.Reactive(Schema.Boolean), onOpen: Props.Action, dialog: Props.Element },
  function DialogStoryView({ idle, onOpen, dialog }) {
    return (
      <section>
        <h1>Dialog</h1>
        <Button label="Open details" tone="primary" disabled={idle} onPress={onOpen} />
        {dialog}
      </section>
    )
  },
)

export const ToastStoryView = Component.make(
  { idle: Props.Reactive(Schema.Boolean), onNotify: Props.Action, onWarn: Props.Action },
  function ToastStoryView({ idle, onNotify, onWarn }) {
    return (
      <section>
        <h1>Toasts</h1>
        <Button label="Show a notice" tone="primary" disabled={idle} onPress={onNotify} />
        <Button label="Show a problem" tone="danger" disabled={idle} onPress={onWarn} />
      </section>
    )
  },
)

export const AccordionStoryView = Component.make(
  { accordion: Props.Element },
  function AccordionStoryView({ accordion }) {
    return (
      <section>
        <h1>Accordion</h1>
        <h2>Questions</h2>
        {accordion}
      </section>
    )
  },
)

export const RadioGroupStoryView = Component.make(
  {
    speed: Props.Element,
    busy: Props.Reactive(Schema.Boolean),
    ordered: Props.Reactive(Schema.String),
    onSubmit: Props.Action,
  },
  function RadioGroupStoryView({ speed, busy, ordered, onSubmit }) {
    return (
      <section>
        <h1>Radio group</h1>
        <form aria-label="Order" onSubmit={Events.prevent(onSubmit)}>
          {speed}
          <SubmitButton label="Order" busy={busy} />
        </form>
        <p>
          Last order: <output aria-label="Last order">{ordered}</output>
        </p>
      </section>
    )
  },
)

export const AlertDialogStoryView = Component.make(
  {
    idle: Props.Reactive(Schema.Boolean),
    project: Props.Reactive(Schema.String),
    onOpen: Props.Action,
    dialog: Props.Element,
  },
  function AlertDialogStoryView({ idle, project, onOpen, dialog }) {
    return (
      <section>
        <h1>Alert dialog</h1>
        <Button label="Delete project" tone="danger" disabled={idle} onPress={onOpen} />
        <p>
          The project is <output aria-label="Project">{project}</output>
        </p>
        {dialog}
      </section>
    )
  },
)

export const SliderStoryView = Component.make(
  { volume: Form.Field(Schema.String) },
  function SliderStoryView({ volume }) {
    return (
      <section>
        <h1>Slider</h1>
        <Slider id="volume" label="Volume" min={0} max={100} step={5} field={volume} />
        <p>
          Set to <output aria-label="Set to">{volume.value}</output>
        </p>
      </section>
    )
  },
)

export const TooltipStoryView = Component.make(
  { tip: Tooltip.Tooltip },
  function TooltipStoryView({ tip }) {
    return (
      <section>
        <h1>Tooltip</h1>
        <button type="button" class="spar-button" {...tip.trigger}>
          Delete project
        </button>
        {tip.bubble}
      </section>
    )
  },
)

export const PopoverStoryView = Component.make(
  { popover: Props.Element },
  function PopoverStoryView({ popover }) {
    return (
      <section>
        <h1>Popover</h1>
        <p class="at-the-edge">{popover}</p>
      </section>
    )
  },
)

export const DatePickerStoryView = Component.make(
  { picker: Props.Element, day: Props.Reactive(Schema.String) },
  function DatePickerStoryView({ picker, day }) {
    return (
      <section>
        <h1>Date picker</h1>
        {picker}
        <p>
          Picked: <output aria-label="Picked start">{day}</output>
        </p>
      </section>
    )
  },
)

export const CalendarStoryView = Component.make(
  { calendar: Props.Element, day: Props.Reactive(Schema.String) },
  function CalendarStoryView({ calendar, day }) {
    return (
      <section>
        <h1>Calendar</h1>
        {calendar}
        <p>
          Picked: <output aria-label="Picked day">{day}</output>
        </p>
      </section>
    )
  },
)

export const ComboboxStoryView = Component.make(
  { combobox: Props.Element, picked: Props.Reactive(Schema.String) },
  function ComboboxStoryView({ combobox, picked }) {
    return (
      <section>
        <h1>Combobox</h1>
        {combobox}
        <p>
          Picked: <output aria-label="Picked fruit">{picked}</output>
        </p>
      </section>
    )
  },
)

export const ListboxStoryView = Component.make(
  { listbox: Props.Element, chosen: Props.Reactive(Schema.String) },
  function ListboxStoryView({ listbox, chosen }) {
    return (
      <section>
        <h1>Listbox</h1>
        {listbox}
        <p>
          Chosen: <output aria-label="Chosen size">{chosen}</output>
        </p>
      </section>
    )
  },
)
