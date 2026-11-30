import { Events, Form, Handle, Reactive, Router } from "spar"
import type { Action, Element } from "spar"
import { Button, Checkbox, Slider, SubmitButton, Switch, TextField, Tooltip } from "@spar/ui"

export const LinkView = ({
  title,
  link,
}: {
  readonly title: string
  readonly link: Router.Link
}) => (
  <li>
    <a href={link.href} onClick={link.onClick}>
      {title}
    </a>
  </li>
)

export const ShellView = ({
  links,
  main,
  page,
  toasts,
}: {
  readonly links: ReadonlyArray<Element>
  readonly main: Handle.Handle
  readonly page: Element
  readonly toasts: Element
}) => (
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

export const WelcomeView = () => (
  <section>
    <h1>Spar components</h1>
    <p>Pick a component from the list. Each page is a small working example.</p>
  </section>
)

export const MissingView = ({ path }: { readonly path: string }) => (
  <section>
    <h1>Nothing here</h1>
    <p role="alert">There is no page at {path}.</p>
  </section>
)

export const ControlsView = (props: {
  readonly name: Form.Field<string>
  readonly plan: Element
  readonly news: Form.Field<boolean>
  readonly busy: Reactive.Reactive<boolean>
  readonly compact: Reactive.Reactive<boolean>
  readonly idle: Reactive.Reactive<boolean>
  readonly saved: Reactive.Reactive<string>
  readonly onSubmit: Action
  readonly onToggleCompact: Action
  readonly onReset: Action
}) => (
  <section>
    <h1>Form controls</h1>
    <form aria-label="Profile" onSubmit={Events.prevent(props.onSubmit)}>
      <TextField id="name" label="Name" hint="As it should appear" type="text" field={props.name} />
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

export const TextView = ({ text }: { readonly text: string }) => <p>{text}</p>

export const TabsStoryView = ({ tabs }: { readonly tabs: Element }) => (
  <section>
    <h1>Tabs</h1>
    {tabs}
  </section>
)

export const MenuStoryView = ({
  menu,
  chosen,
}: {
  readonly menu: Element
  readonly chosen: Reactive.Reactive<string>
}) => (
  <section>
    <h1>Menu</h1>
    {menu}
    <p>
      Last choice: <output aria-label="Last choice">{chosen}</output>
    </p>
  </section>
)

export const DialogStoryView = ({
  idle,
  onOpen,
  dialog,
}: {
  readonly idle: Reactive.Reactive<boolean>
  readonly onOpen: Action
  readonly dialog: Element
}) => (
  <section>
    <h1>Dialog</h1>
    <Button label="Open details" tone="primary" disabled={idle} onPress={onOpen} />
    {dialog}
  </section>
)

export const ToastStoryView = ({
  idle,
  onNotify,
  onWarn,
}: {
  readonly idle: Reactive.Reactive<boolean>
  readonly onNotify: Action
  readonly onWarn: Action
}) => (
  <section>
    <h1>Toasts</h1>
    <Button label="Show a notice" tone="primary" disabled={idle} onPress={onNotify} />
    <Button label="Show a problem" tone="danger" disabled={idle} onPress={onWarn} />
  </section>
)

export const AccordionStoryView = ({ accordion }: { readonly accordion: Element }) => (
  <section>
    <h1>Accordion</h1>
    <h2>Questions</h2>
    {accordion}
  </section>
)

export const RadioGroupStoryView = ({
  speed,
  busy,
  ordered,
  onSubmit,
}: {
  readonly speed: Element
  readonly busy: Reactive.Reactive<boolean>
  readonly ordered: Reactive.Reactive<string>
  readonly onSubmit: Action
}) => (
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

export const AlertDialogStoryView = ({
  idle,
  project,
  onOpen,
  dialog,
}: {
  readonly idle: Reactive.Reactive<boolean>
  readonly project: Reactive.Reactive<string>
  readonly onOpen: Action
  readonly dialog: Element
}) => (
  <section>
    <h1>Alert dialog</h1>
    <Button label="Delete project" tone="danger" disabled={idle} onPress={onOpen} />
    <p>
      The project is <output aria-label="Project">{project}</output>
    </p>
    {dialog}
  </section>
)

export const SliderStoryView = ({ volume }: { readonly volume: Form.Field<string> }) => (
  <section>
    <h1>Slider</h1>
    <Slider id="volume" label="Volume" min={0} max={100} step={5} field={volume} />
    <p>
      Set to <output aria-label="Set to">{volume.value}</output>
    </p>
  </section>
)

export const TooltipStoryView = ({ tip }: { readonly tip: Tooltip.Tooltip }) => (
  <section>
    <h1>Tooltip</h1>
    <button type="button" class="spar-button" use={tip.trigger}>
      Delete project
    </button>
    {tip.bubble}
  </section>
)

export const PopoverStoryView = ({ popover }: { readonly popover: Element }) => (
  <section>
    <h1>Popover</h1>
    <p class="at-the-edge">{popover}</p>
  </section>
)

export const DatePickerStoryView = ({
  picker,
  day,
}: {
  readonly picker: Element
  readonly day: Reactive.Reactive<string>
}) => (
  <section>
    <h1>Date picker</h1>
    {picker}
    <p>
      Picked: <output aria-label="Picked start">{day}</output>
    </p>
  </section>
)

export const CalendarStoryView = ({
  calendar,
  day,
}: {
  readonly calendar: Element
  readonly day: Reactive.Reactive<string>
}) => (
  <section>
    <h1>Calendar</h1>
    {calendar}
    <p>
      Picked: <output aria-label="Picked day">{day}</output>
    </p>
  </section>
)

export const ComboboxStoryView = ({
  combobox,
  picked,
}: {
  readonly combobox: Element
  readonly picked: Reactive.Reactive<string>
}) => (
  <section>
    <h1>Combobox</h1>
    {combobox}
    <p>
      Picked: <output aria-label="Picked fruit">{picked}</output>
    </p>
  </section>
)

export const ListboxStoryView = ({
  listbox,
  chosen,
}: {
  readonly listbox: Element
  readonly chosen: Reactive.Reactive<string>
}) => (
  <section>
    <h1>Listbox</h1>
    {listbox}
    <p>
      Chosen: <output aria-label="Chosen size">{chosen}</output>
    </p>
  </section>
)
