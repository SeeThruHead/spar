# The kit beside Effect UI's kit

`@effect/ui-kit` at 87a704b and at 092046a exports the same 48 modules: 44 components and 4 helper
modules (ListNavigation, Positioning, Typeahead, VirtualKeyboard). `@spar/ui` has a component for each
of the 44, and 7 they do not have. Theirs was read from its source at 092046a. Ours is this repo.

## What differs in kind

- **Theirs is headless, and ours is for most of the kit so far.** A component gives parts (`root`,
  `trigger`, `popup`) with behaviour and ARIA, and the app draws and styles the markup. Ours does that
  from `@spar/ui/headless` for the overlays, menus, tabs, accordions, toggles, radios, checkboxes, toolbars,
  navigation, tables, lists, dates and fields, with parts an element takes by `use`, and the drawn components are the same
  parts with classes. The rest draw their markup and take their look from one stylesheet.
- **Theirs is controlled.** The app's Model holds whether a menu is open. Ours keeps that as the
  component's own UI state, in the log and the devtools with nothing wired, and takes values
  (`value`, `onChange`) from the app. Theirs lets the app refuse an open or a close. Ours does in
  Popover, Tooltip, PreviewCard, Menu, ContextMenu, Menubar, Tabs, Accordion, Collapsible, NavigationMenu,
  Table, Listbox, Combobox, Autocomplete and the date pickers, when given what is held; a dialog is shown and hidden by its app.
- **Theirs has more options in nearly every row below:** disabled parts, orientation, locale, enter and
  exit transitions, focus overrides, portals and placement.
- **Ours is checked by a Schema for every prop, and in three browsers.** Each component has tests by
  role and keyboard, and a story checked by axe at three sizes in Chromium, Firefox and WebKit.

## Component by component

"Less" is what theirs does that ours does not. "More" is the other way. A blank is not a claim that
there is nothing, only that nothing was found by reading their props, parts and docs.

| Theirs            | Ours                | Ours does less                                                                                          | Ours does more                                          |
| ----------------- | ------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Accordion         | `Accordion`         | Disabled items, horizontal, found by the browser's search while closed, exit transitions                |                                                         |
| AlertDialog       | `AlertDialog`       | Nesting, transitions                                                                                    |                                                         |
| Autocomplete      | `Autocomplete`      | Own filter, groups, grid, clear button, modes, virtual lists                                            |                                                         |
| Avatar            | `Avatar`            | A delay before the fallback                                                                             | Works out the initials                                  |
| Button            | `Button`            | Focusable while disabled                                                                                | Three tones                                             |
| Calendar          | `Calendar`          | Locale (ours is US English, weeks from Sunday), least and greatest day, unavailable days                |                                                         |
| Checkbox          | `Checkbox`          | Read-only, required, a value of its own                                                                 | Bound to a form's field, with its problem               |
| CheckboxGroup     | `CheckboxGroup`     | Disabled                                                                                                |                                                         |
| Collapsible       | `Collapsible`       | Disabled, its size while it opens, found by the browser's search while closed                           |                                                         |
| Combobox          | `Combobox`          | Several values, groups, own filter, locale                                                              |                                                         |
| ContextMenu       | `ContextMenu`       | What `Menu` does less                                                                                   |                                                         |
| DateField         | `DateField`         | Disabled, read-only, required                                                                           |                                                         |
| DatePicker        | `DatePicker`        | Typing the date, least and greatest day, locale                                                         |                                                         |
| Dialog            | `Dialog`            | The native `<dialog>`, not modal, nesting, transitions, chosen first and last focus                     | Its content is an Effect, whose needs are in its type   |
| DirectionProvider | `DirectionProvider` |                                                                                                         | Writes `dir` too                                        |
| Drawer            | `Drawer`            | Snap points, swiping open, speed of the swipe, nesting, the virtual keyboard                            |                                                         |
| Field             | `Field`             | Touched and focused states, legends, generated ids                                                      |                                                         |
| Fieldset          | `Fieldset`          |                                                                                                         |                                                         |
| FileDrop          | `FileDrop`          | Disabled                                                                                                | Names what was refused, in an alert                     |
| Form              | `FormRoot`          |                                                                                                         | Waits for the server's answer before it moves focus     |
| Input             | `Input`             |                                                                                                         |                                                         |
| Menu              | `Menu`              | Submenus, checkbox and radio items, groups, links, separators, search, opening on hover                 |                                                         |
| Menubar           | `Menubar`           | Vertical, modal, what `Menu` does less                                                                  |                                                         |
| Meter             | `Meter`             |                                                                                                         |                                                         |
| NavigationMenu    | `NavigationMenu`    | Vertical                                                                                                | Lists of links that open; theirs is a list of links     |
| NumberField       | `NumberField`       | Locale formats, currency and percent, small steps, wheel and drag scrubbing                             |                                                         |
| OTPField          | `OTPField`          | Masking, submitting by itself, editing one character in the middle by pressing its slot                 | One real text input under the slots                     |
| Popover           | `Popover`           | Arrow, backdrop, opening on hover, chosen placement, transitions                                        |                                                         |
| PreviewCard       | `PreviewCard`       | Arrow, several triggers, transitions                                                                    |                                                         |
| Progress          | `Progress`          | A least value, text for its value                                                                       |                                                         |
| RadioGroup        | `RadioGroup`        | Indicator transitions, outside a form                                                                   | Native radios, bound to a form's field with its problem |
| RangeCalendar     | `RangeCalendar`     | What `Calendar` does less                                                                               |                                                         |
| ScrollArea        | `ScrollArea`        | Drawn scrollbars, states for what is past each edge                                                     |                                                         |
| Select            | `Listbox`, `Select` | Several values, groups, items lined up with the trigger, scroll arrows                                  | `Select` is the native control, bound to a form's field |
| Separator         | `Separator`         |                                                                                                         |                                                         |
| Slider            | `Slider`            | Two thumbs, vertical, large steps                                                                       | The native range, bound to a form's field               |
| Switch            | `Switch`            | Read-only, required, a name and value to post                                                           |                                                         |
| Tabs              | `Tabs`              | Vertical, an indicator that moves, panels not mounted until shown                                       |                                                         |
| Toast             | `Toast`             | Titles, actions, stacking, waiting while hovered or away, a limit                                       | Toasts are actions of a store, in the log               |
| Toggle            | `Toggle`            | Disabled                                                                                                |                                                         |
| ToggleGroup       | `ToggleGroup`       | Disabled, vertical                                                                                      |                                                         |
| Toolbar           | `Toolbar`           | Links and inputs in it, disabled, vertical                                                              |                                                         |
| Tooltip           | `Tooltip.make`      | Delays, a shared delay, arrow, staying open while it is hovered                                         |                                                         |
| VirtualList       | `VirtualList`       | Rows of measured or given sizes, grids, tables, scrolling to a row, following the end, window scrolling |                                                         |

Ours alone: `Breadcrumb`, `DateRangePicker`, `Listbox` beside a native `Select`, `Pagination`,
`SubmitButton`, `Table` and `TextField`.
