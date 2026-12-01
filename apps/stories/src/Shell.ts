import { Effect } from "effect"
import { Handle, Router, View } from "spar"
import { Toast } from "@spar/ui"
import {
  AccordionStory,
  AlertDialogStory,
  CalendarStory,
  ComboboxStory,
  DatePickerStory,
  Controls,
  DialogStory,
  ListboxStory,
  MenuStory,
  PopoverStory,
  RadioGroupStory,
  SliderStory,
  TabsStory,
  ToastStory,
  TooltipStory,
} from "./stories.ts"
import {
  AvatarStory,
  BreadcrumbStory,
  PaginationStory,
  ProgressStory,
  ToggleGroupStory,
  ToggleStory,
} from "./SmallStories.tsx"
import {
  ContextMenuStory,
  NavigationMenuStory,
  NumberFieldStory,
  ScrollAreaStory,
  ToolbarStory,
} from "./MenuStories.tsx"
import { ControlledStory, HeadlessStory } from "./HeadlessStories.tsx"
import { FullMenuStory } from "./FullMenuStories.tsx"
import { CalendarOptionsStory } from "./CalendarStories.tsx"
import { ListStory } from "./ListStories.tsx"
import { PleatStory, TwinsStory } from "./PleatStories.tsx"
import { ChannelStory } from "./ChannelStories.tsx"
import { HostStory } from "./HostStories.tsx"
import {
  DateRangePickerStory,
  FileDropStory,
  TableStory,
  VirtualListStory,
} from "./DataStories.tsx"
import {
  AutocompleteStory,
  CheckboxGroupStory,
  DateFieldStory,
  FieldStory,
  FieldsetStory,
  FormStory,
  MeterStory,
  OTPFieldStory,
  SeparatorStory,
} from "./FormStories.tsx"
import {
  CollapsibleStory,
  DirectionStory,
  DrawerStory,
  MenubarStory,
  PreviewCardStory,
  RangeCalendarStory,
} from "./LayerStories.tsx"
import { LinkView, MissingView, ShellView, WelcomeView } from "./StoryViews.tsx"

const home = Router.route("/")
const controls = Router.route("/controls")
const tabs = Router.route("/tabs")
const menu = Router.route("/menu")
const accordion = Router.route("/accordion")
const radioGroup = Router.route("/radio-group")
const dialog = Router.route("/dialog")
const alertDialog = Router.route("/alert-dialog")
const slider = Router.route("/slider")
const toast = Router.route("/toast")
const tooltip = Router.route("/tooltip")
const popover = Router.route("/popover")
const listbox = Router.route("/listbox")
const combobox = Router.route("/combobox")
const calendar = Router.route("/calendar")
const datePicker = Router.route("/date-picker")
const toggle = Router.route("/toggle")
const toggleGroup = Router.route("/toggle-group")
const progress = Router.route("/progress")
const avatar = Router.route("/avatar")
const breadcrumb = Router.route("/breadcrumb")
const pagination = Router.route("/pagination")
const contextMenu = Router.route("/context-menu")
const headless = Router.route("/headless")
const channels = Router.route("/channels")
const fullMenu = Router.route("/full-menu")
const lists = Router.route("/lists")
const calendarOptions = Router.route("/calendar-options")
const pleat = Router.route("/pleat")
const twins = Router.route("/twins")
const host = Router.route("/host")
const controlled = Router.route("/controlled")
const navigationMenu = Router.route("/navigation-menu")
const toolbar = Router.route("/toolbar")
const scrollArea = Router.route("/scroll-area")
const numberField = Router.route("/number-field")
const virtualList = Router.route("/virtual-list")
const table = Router.route("/table")
const fileDrop = Router.route("/file-drop")
const dateRangePicker = Router.route("/date-range-picker")
const meter = Router.route("/meter")
const separator = Router.route("/separator")
const field = Router.route("/field")
const fieldset = Router.route("/fieldset")
const form = Router.route("/form")
const checkboxGroup = Router.route("/checkbox-group")
const otpField = Router.route("/otp-field")
const dateField = Router.route("/date-field")
const autocomplete = Router.route("/autocomplete")
const collapsible = Router.route("/collapsible")
const menubar = Router.route("/menubar")
const drawer = Router.route("/drawer")
const previewCard = Router.route("/preview-card")
const rangeCalendar = Router.route("/range-calendar")
const direction = Router.route("/direction")

export const Shell = Effect.fn("Shell")(function* () {
  const router = yield* Router.Router
  const main = yield* Handle.make

  yield* Router.focusOnChange(main)

  return {
    main,
    links: [
      LinkView({ title: "Form controls", link: router.link(controls, {}) }),
      LinkView({ title: "Tabs", link: router.link(tabs, {}) }),
      LinkView({ title: "Radio group", link: router.link(radioGroup, {}) }),
      LinkView({ title: "Accordion", link: router.link(accordion, {}) }),
      LinkView({ title: "Menu", link: router.link(menu, {}) }),
      LinkView({ title: "Dialog", link: router.link(dialog, {}) }),
      LinkView({ title: "Alert dialog", link: router.link(alertDialog, {}) }),
      LinkView({ title: "Slider", link: router.link(slider, {}) }),
      LinkView({ title: "Toasts", link: router.link(toast, {}) }),
      LinkView({ title: "Tooltip", link: router.link(tooltip, {}) }),
      LinkView({ title: "Popover", link: router.link(popover, {}) }),
      LinkView({ title: "Listbox", link: router.link(listbox, {}) }),
      LinkView({ title: "Combobox", link: router.link(combobox, {}) }),
      LinkView({ title: "Calendar", link: router.link(calendar, {}) }),
      LinkView({ title: "Date picker", link: router.link(datePicker, {}) }),
      LinkView({ title: "Toggle", link: router.link(toggle, {}) }),
      LinkView({ title: "Toggle group", link: router.link(toggleGroup, {}) }),
      LinkView({ title: "Progress", link: router.link(progress, {}) }),
      LinkView({ title: "Avatar", link: router.link(avatar, {}) }),
      LinkView({ title: "Breadcrumb", link: router.link(breadcrumb, {}) }),
      LinkView({ title: "Pagination", link: router.link(pagination, {}) }),
      LinkView({ title: "Context menu", link: router.link(contextMenu, {}) }),
      LinkView({ title: "Headless", link: router.link(headless, {}) }),
      LinkView({ title: "Host", link: router.link(host, {}) }),
      LinkView({ title: "Calendar options", link: router.link(calendarOptions, {}) }),
      LinkView({ title: "Lists", link: router.link(lists, {}) }),
      LinkView({ title: "Full menu", link: router.link(fullMenu, {}) }),
      LinkView({ title: "Pleat", link: router.link(pleat, {}) }),
      LinkView({ title: "Twins", link: router.link(twins, {}) }),
      LinkView({ title: "Channels", link: router.link(channels, {}) }),
      LinkView({ title: "Controlled", link: router.link(controlled, {}) }),
      LinkView({ title: "Navigation menu", link: router.link(navigationMenu, {}) }),
      LinkView({ title: "Toolbar", link: router.link(toolbar, {}) }),
      LinkView({ title: "Scroll area", link: router.link(scrollArea, {}) }),
      LinkView({ title: "Number field", link: router.link(numberField, {}) }),
      LinkView({ title: "Virtual list", link: router.link(virtualList, {}) }),
      LinkView({ title: "Table", link: router.link(table, {}) }),
      LinkView({ title: "File drop", link: router.link(fileDrop, {}) }),
      LinkView({ title: "Date range picker", link: router.link(dateRangePicker, {}) }),
      LinkView({ title: "Meter", link: router.link(meter, {}) }),
      LinkView({ title: "Separator", link: router.link(separator, {}) }),
      LinkView({ title: "Field and input", link: router.link(field, {}) }),
      LinkView({ title: "Fieldset", link: router.link(fieldset, {}) }),
      LinkView({ title: "Form", link: router.link(form, {}) }),
      LinkView({ title: "Checkbox group", link: router.link(checkboxGroup, {}) }),
      LinkView({ title: "One-time code", link: router.link(otpField, {}) }),
      LinkView({ title: "Date field", link: router.link(dateField, {}) }),
      LinkView({ title: "Autocomplete", link: router.link(autocomplete, {}) }),
      LinkView({ title: "Collapsible", link: router.link(collapsible, {}) }),
      LinkView({ title: "Menubar", link: router.link(menubar, {}) }),
      LinkView({ title: "Drawer", link: router.link(drawer, {}) }),
      LinkView({ title: "Preview card", link: router.link(previewCard, {}) }),
      LinkView({ title: "Range calendar", link: router.link(rangeCalendar, {}) }),
      LinkView({ title: "Direction", link: router.link(direction, {}) }),
    ],
    page: yield* Router.outlet({
      routes: [
        Router.on(home, WelcomeView),
        Router.on(controls, Controls),
        Router.on(tabs, TabsStory),
        Router.on(radioGroup, RadioGroupStory),
        Router.on(accordion, AccordionStory),
        Router.on(menu, MenuStory),
        Router.on(dialog, DialogStory),
        Router.on(alertDialog, AlertDialogStory),
        Router.on(slider, SliderStory),
        Router.on(toast, ToastStory),
        Router.on(tooltip, TooltipStory),
        Router.on(popover, PopoverStory),
        Router.on(listbox, ListboxStory),
        Router.on(combobox, ComboboxStory),
        Router.on(calendar, CalendarStory),
        Router.on(datePicker, DatePickerStory),
        Router.on(toggle, ToggleStory),
        Router.on(toggleGroup, ToggleGroupStory),
        Router.on(progress, ProgressStory),
        Router.on(avatar, AvatarStory),
        Router.on(breadcrumb, BreadcrumbStory),
        Router.on(pagination, PaginationStory),
        Router.on(contextMenu, ContextMenuStory),
        Router.on(headless, HeadlessStory),
        Router.on(channels, ChannelStory),
        Router.on(fullMenu, FullMenuStory),
        Router.on(lists, ListStory),
        Router.on(calendarOptions, CalendarOptionsStory),
        Router.on(pleat, PleatStory),
        Router.on(twins, TwinsStory),
        Router.on(host, HostStory),
        Router.on(controlled, ControlledStory),
        Router.on(navigationMenu, NavigationMenuStory),
        Router.on(toolbar, ToolbarStory),
        Router.on(scrollArea, ScrollAreaStory),
        Router.on(numberField, NumberFieldStory),
        Router.on(virtualList, VirtualListStory),
        Router.on(table, TableStory),
        Router.on(fileDrop, FileDropStory),
        Router.on(dateRangePicker, DateRangePickerStory),
        Router.on(meter, MeterStory),
        Router.on(separator, SeparatorStory),
        Router.on(field, FieldStory),
        Router.on(fieldset, FieldsetStory),
        Router.on(form, FormStory),
        Router.on(checkboxGroup, CheckboxGroupStory),
        Router.on(otpField, OTPFieldStory),
        Router.on(dateField, DateFieldStory),
        Router.on(autocomplete, AutocompleteStory),
        Router.on(collapsible, CollapsibleStory),
        Router.on(menubar, MenubarStory),
        Router.on(drawer, DrawerStory),
        Router.on(previewCard, PreviewCardStory),
        Router.on(rangeCalendar, RangeCalendarStory),
        Router.on(direction, DirectionStory),
      ],
      otherwise: MissingView,
    }),
    toasts: yield* View.mount(Toast.Viewport, {}),
  }
}, Effect.map(ShellView))
