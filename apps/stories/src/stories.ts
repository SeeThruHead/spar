import { Effect, Schema, pipe } from "effect"
import { Component, Form, Reactive, Store, UiState } from "spar"
import {
  Accordion,
  AlertDialog,
  Calendar,
  Combobox,
  DatePicker,
  Dialog,
  Listbox,
  Menu,
  Popover,
  RadioGroup,
  Select,
  Tabs,
  Toast,
  Tooltip,
} from "@spar/ui"
import {
  AccordionStoryView,
  AlertDialogStoryView,
  CalendarStoryView,
  ComboboxStoryView,
  DatePickerStoryView,
  ControlsView,
  DialogStoryView,
  ListboxStoryView,
  MenuStoryView,
  PopoverStoryView,
  RadioGroupStoryView,
  SliderStoryView,
  TooltipStoryView,
  TabsStoryView,
  TextView,
  ToastStoryView,
} from "./StoryViews.tsx"

const Profile = Schema.Struct({
  name: Schema.String.check(Schema.makeFilter((text) => text.trim().length > 0 || "Enter a name")),
  plan: Schema.String,
  news: Schema.Boolean,
})

const idle = Reactive.succeed(false)

class Saved extends Store.Tag<Saved>()("stories/Saved", {
  state: Schema.String,
  initialState: "nothing yet",
  actions: {
    saved: Store.action(Schema.String, (_before: string, text) => text),
  },
  selectors: {
    text: Store.selector(Schema.String, (text: string) => text),
  },
}) {}

const ControlsForm = Component.make(
  {},
  function* ControlsForm() {
    const store = yield* Saved
    const form = yield* Form.make(Profile, { name: "", plan: "team", news: false })
    const compact = yield* UiState.make("compact", Schema.Boolean, false)

    return {
      name: form.field("name"),
      plan: Select({
        id: "plan",
        label: "Plan",
        field: form.field("plan"),
        options: [
          { value: "free", label: "Free" },
          { value: "team", label: "Team" },
        ],
      }),
      news: form.field("news"),
      busy: form.submitting,
      compact,
      idle,
      saved: store.select.text,
      onSubmit: form.submit((profile) =>
        store.commands.saved(`${profile.name} on the ${profile.plan} plan`),
      ),
      onToggleCompact: UiState.update(compact, (on) => !on),
      onReset: form.reset,
    }
  },
  ControlsView,
)

export const Controls = Saved.with(ControlsForm)

export const TabsStory = Component.make(
  {},
  function* TabsStory() {
    return {
      tabs: yield* Tabs.mount({
        label: "Project sections",
        tabs: [
          {
            id: "overview",
            title: "Overview",
            content: TextView({ text: "What the project is." }),
          },
          { id: "members", title: "Members", content: TextView({ text: "Who is on it." }) },
          { id: "billing", title: "Billing", content: TextView({ text: "What it costs." }) },
        ],
      }),
    }
  },
  TabsStoryView,
)

export const AccordionStory = Component.make(
  {},
  function* AccordionStory() {
    return {
      accordion: yield* Accordion.mount({
        several: false,
        sections: [
          {
            id: "billing",
            title: "Billing",
            content: TextView({ text: "Invoices go out monthly." }),
          },
          { id: "access", title: "Access", content: TextView({ text: "Owners invite members." }) },
          { id: "data", title: "Your data", content: TextView({ text: "Export it at any time." }) },
        ],
      }),
    }
  },
  AccordionStoryView,
)

const Delivery = Schema.Struct({
  speed: Schema.String.check(Schema.makeFilter((speed) => speed !== "" || "Pick a speed")),
})

class Ordered extends Store.Tag<Ordered>()("stories/Ordered", {
  state: Schema.String,
  initialState: "nothing yet",
  actions: {
    ordered: Store.action(Schema.String, (_before: string, speed) => speed),
  },
  selectors: {
    speed: Store.selector(Schema.String, (speed: string) => speed),
  },
}) {}

const DeliveryForm = Component.make(
  {},
  function* DeliveryForm() {
    const store = yield* Ordered
    const form = yield* Form.make(Delivery, { speed: "" })

    return {
      speed: RadioGroup({
        id: "speed",
        label: "Delivery",
        field: form.field("speed"),
        choices: [
          { value: "standard", label: "Standard" },
          { value: "express", label: "Express" },
          { value: "pickup", label: "Pick up" },
        ],
      }),
      busy: form.submitting,
      ordered: store.select.speed,
      onSubmit: form.submit(({ speed }) => store.commands.ordered(speed)),
    }
  },
  RadioGroupStoryView,
)

export const RadioGroupStory = Ordered.with(DeliveryForm)

export const MenuStory = Component.make(
  {},
  function* MenuStory() {
    const chosen = yield* UiState.make("chosen", Schema.String, "none")

    return {
      chosen,
      menu: yield* Menu.mount({
        label: "More actions",
        text: "More actions",
        items: [
          { label: "Rename", onChoose: UiState.set(chosen, "Rename") },
          { label: "Duplicate", onChoose: UiState.set(chosen, "Duplicate") },
          { label: "Archive", onChoose: UiState.set(chosen, "Archive") },
        ],
      }),
    }
  },
  MenuStoryView,
)

export const DialogStory = Component.make(
  {},
  function* DialogStory() {
    const open = yield* UiState.make("open", Schema.Boolean, false)

    return {
      idle,
      onOpen: UiState.set(open, true),
      dialog: yield* pipe(
        open,
        Reactive.when(
          Dialog(
            { id: "details", title: "Project details" },
            Effect.sync(() =>
              TextView({ text: "Created last spring, three members, on the team plan." }),
            ),
          ),
          { onClose: UiState.set(open, false) },
        ),
      ),
    }
  },
  DialogStoryView,
)

export const AlertDialogStory = Component.make(
  {},
  function* AlertDialogStory() {
    const open = yield* UiState.make("open", Schema.Boolean, false)
    const kept = yield* UiState.make("kept", Schema.Boolean, true)

    return {
      idle,
      project: Reactive.map(kept, (now) => (now ? "kept" : "deleted")),
      onOpen: UiState.set(open, true),
      dialog: yield* pipe(
        open,
        Reactive.when(AlertDialog, {
          id: "delete",
          title: "Delete the project?",
          text: "Everyone on the team loses it. This cannot be undone.",
          confirm: "Delete it",
          cancel: "Keep it",
          onConfirm: [UiState.set(open, false), UiState.set(kept, false)],
          onCancel: UiState.set(open, false),
        }),
      ),
    }
  },
  AlertDialogStoryView,
)

const Sound = Schema.Struct({ volume: Schema.String })

export const SliderStory = Component.make(
  {},
  function* SliderStory() {
    const form = yield* Form.make(Sound, { volume: "30" })

    return { volume: form.field("volume") }
  },
  SliderStoryView,
)

export const ToastStory = Component.make(
  {},
  function* ToastStory() {
    const toasts = yield* Toast.Toasts

    return {
      idle,
      onNotify: toasts.show("Your changes are saved", "success"),
      onWarn: toasts.show("The server could not be reached", "problem"),
    }
  },
  ToastStoryView,
)

export const TooltipStory = Component.make(
  {},
  function* TooltipStory() {
    return { tip: yield* Tooltip.make("Removes the project for everyone on the team") }
  },
  TooltipStoryView,
)

export const PopoverStory = Component.make(
  {},
  function* PopoverStory() {
    return {
      popover: yield* Popover.mount({
        label: "Sharing",
        text: "Share",
        content: TextView({
          text: "Anyone with the link can view this project. Members can also edit it and invite others.",
        }),
      }),
    }
  },
  PopoverStoryView,
)

export const DatePickerStory = Component.make(
  {},
  function* DatePickerStory() {
    const day = yield* UiState.make("start", Schema.String, "2026-11-26")

    return {
      day,
      picker: yield* DatePicker.mount({
        label: "Start",
        name: "start",
        value: day,
        onChange: (picked) => UiState.set(day, picked),
      }),
    }
  },
  DatePickerStoryView,
)

export const CalendarStory = Component.make(
  {},
  function* CalendarStory() {
    const day = yield* UiState.make("day", Schema.String, "2026-11-26")

    return {
      day,
      calendar: yield* Calendar.mount({
        label: "Due date",
        value: day,
        autoFocus: false,
        onChange: (picked) => UiState.set(day, picked),
      }),
    }
  },
  CalendarStoryView,
)

export const ComboboxStory = Component.make(
  {},
  function* ComboboxStory() {
    const fruit = yield* UiState.make("fruit", Schema.String, "")

    return {
      picked: fruit,
      combobox: yield* Combobox.mount({
        label: "Fruit",
        name: "fruit",
        choices: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "mango", label: "Mango" },
          { value: "orange", label: "Orange" },
        ],
        value: fruit,
        onChange: (value) => UiState.set(fruit, value),
      }),
    }
  },
  ComboboxStoryView,
)

export const ListboxStory = Component.make(
  {},
  function* ListboxStory() {
    const size = yield* UiState.make("size", Schema.String, "m")

    return {
      chosen: size,
      listbox: yield* Listbox.mount({
        label: "Size",
        name: "size",
        choices: [
          { value: "s", label: "Small" },
          { value: "m", label: "Medium" },
          { value: "l", label: "Large" },
        ],
        value: size,
        onChange: (value) => UiState.set(size, value),
      }),
    }
  },
  ListboxStoryView,
)
