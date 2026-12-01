import { Effect, pipe } from "effect"
import { Part, Props, View } from "spar"
import * as Headless from "@spar/ui/headless"
import * as Look from "@spar/ui-pleat"

const { css } = Look

const tagged = (side: "kit" | "pleat", name: string): Part.Part =>
  Part.make({ "data-side-of": side, "data-twin": name })

const kit = (name: string): Part.Part => tagged("kit", name)

const pleat = (name: string): Part.Part => tagged("pleat", name)

const ButtonTwins = () => (
  <div>
    <button use={kit("button")} class="spar-button">
      A
    </button>
    <button use={pleat("button")} class={css(Look.Button.base)}>
      A
    </button>
    <button use={kit("primary")} class="spar-button spar-primary">
      A
    </button>
    <button use={pleat("primary")} class={css(Look.Button.base, Look.Button.primary)}>
      A
    </button>
    <button use={kit("quiet")} class="spar-button spar-quiet">
      A
    </button>
    <button use={pleat("quiet")} class={css(Look.Button.base, Look.Button.quiet)}>
      A
    </button>
    <button use={kit("danger")} class="spar-button spar-danger">
      A
    </button>
    <button use={pleat("danger")} class={css(Look.Button.base, Look.Button.danger)}>
      A
    </button>
    <button use={kit("disabled")} class="spar-button" disabled={true}>
      A
    </button>
    <button use={pleat("disabled")} class={css(Look.Button.base)} disabled={true}>
      A
    </button>
    <button use={kit("toggle")} class="spar-toggle" aria-pressed={false}>
      A
    </button>
    <button use={pleat("toggle")} class={css(Look.Toggle.root)} aria-pressed={false}>
      A
    </button>
    <button use={kit("toggle on")} class="spar-toggle" aria-pressed={true}>
      A
    </button>
    <button use={pleat("toggle on")} class={css(Look.Toggle.root)} aria-pressed={true}>
      A
    </button>
    <button use={kit("switch")} class="spar-switch" role="switch" aria-checked={true}>
      <span use={kit("thumb on")} class="spar-switch-thumb" />A
    </button>
    <button use={pleat("switch")} class={css(Look.Switch.root)} role="switch" aria-checked={true}>
      <span use={pleat("thumb on")} class={css(Look.Switch.thumb)} />A
    </button>
    <button class="spar-switch" role="switch" aria-checked={false}>
      <span use={kit("thumb off")} class="spar-switch-thumb" />B
    </button>
    <button class={css(Look.Switch.root)} role="switch" aria-checked={false}>
      <span use={pleat("thumb off")} class={css(Look.Switch.thumb)} />B
    </button>
    <button use={kit("listbox")} class="spar-button spar-quiet spar-listbox-button">
      A
    </button>
    <button use={pleat("listbox")} class={css(Look.Listbox.trigger)}>
      A
    </button>
  </div>
)

const SurfaceTwins = () => (
  <div>
    <div use={kit("popover")} class="spar-popover">
      A
    </div>
    <div use={pleat("popover")} class={css(Look.Popover.popup)}>
      A
    </div>
    <div use={kit("tooltip")} class="spar-tooltip">
      A
    </div>
    <div use={pleat("tooltip")} class={css(Look.Tooltip.popup)}>
      A
    </div>
    <div use={kit("dialog")} class="spar-dialog">
      A
    </div>
    <div use={pleat("dialog")} class={css(Look.Dialog.popup)}>
      A
    </div>
    <div use={kit("drawer")} class="spar-drawer" data-side="bottom">
      A
    </div>
    <div use={pleat("drawer")} class={css(Look.Drawer.popup)} data-side="bottom">
      A
    </div>
    <div use={kit("date panel")} class="spar-popover spar-date-panel">
      A
    </div>
    <div use={pleat("date panel")} class={css(Look.DatePicker.popup)}>
      A
    </div>
    <ul use={kit("menu")} class="spar-menu" role="presentation">
      <li>
        <button use={kit("menu item")} role="menuitem">
          A
        </button>
      </li>
    </ul>
    <ul use={pleat("menu")} class={css(Look.Menu.popup)} role="presentation">
      <li>
        <button use={pleat("menu item")} class={css(Look.Menu.item)}>
          A
        </button>
      </li>
    </ul>
    <ul class="spar-menu" role="presentation">
      <li>
        <button use={kit("menu check")} role="menuitemcheckbox" aria-checked={true}>
          A
        </button>
        <button use={kit("menu radio")} role="menuitemradio" aria-checked={true}>
          A
        </button>
        <button use={kit("menu off")} role="menuitem" aria-disabled={true}>
          A
        </button>
        <a use={kit("menu link")} role="menuitem" href="#a">
          A
        </a>
        <button use={kit("menu sub")} class="spar-menu-sub" role="menuitem">
          A
        </button>
        <span use={kit("menu label")} class="spar-menu-label">
          A
        </span>
        <div use={kit("menu separator")} class="spar-menu-separator" />
      </li>
    </ul>
    <ul class={css(Look.Menu.popup)} role="presentation">
      <li>
        <button use={pleat("menu check")} class={css(Look.Menu.check)} aria-checked={true}>
          A
        </button>
        <button use={pleat("menu radio")} class={css(Look.Menu.radio)} aria-checked={true}>
          A
        </button>
        <button use={pleat("menu off")} class={css(Look.Menu.item)} aria-disabled={true}>
          A
        </button>
        <a use={pleat("menu link")} class={css(Look.Menu.link)} href="#a">
          A
        </a>
        <button use={pleat("menu sub")} class={css(Look.Menu.submenu)}>
          A
        </button>
        <span use={pleat("menu label")} class={css(Look.Menu.label)}>
          A
        </span>
        <div use={pleat("menu separator")} class={css(Look.Menu.separator)} />
      </li>
    </ul>
    <ul class="spar-menu spar-listbox" role="presentation">
      <li use={kit("option")} role="option" aria-selected={true}>
        A
      </li>
    </ul>
    <ul class={css(Look.Listbox.popup)} role="presentation">
      <li use={pleat("option")} class={css(Look.Listbox.option)} aria-selected={true}>
        A
      </li>
    </ul>
    <ul class="spar-menu spar-listbox" role="presentation" aria-multiselectable={true}>
      <li use={kit("option of several")} role="option" aria-selected={true}>
        A
      </li>
      <li use={kit("option off")} role="option" aria-selected={false} aria-disabled={true}>
        B
      </li>
      <li use={kit("option marked")} role="option" aria-selected={false} data-highlighted="">
        C
      </li>
    </ul>
    <ul class={css(Look.Listbox.popup)} role="presentation">
      <li
        use={pleat("option of several")}
        class={css(Look.Listbox.optionOfSeveral)}
        aria-selected={true}
      >
        A
      </li>
      <li
        use={pleat("option off")}
        class={css(Look.Listbox.optionOfSeveral)}
        aria-selected={false}
        aria-disabled={true}
      >
        B
      </li>
      <li
        use={pleat("option marked")}
        class={css(Look.Listbox.optionOfSeveral)}
        aria-selected={false}
        data-highlighted=""
      >
        C
      </li>
    </ul>
    <span use={kit("chips")} class="spar-anchor spar-chips">
      <span use={kit("chip")} class="spar-chip">
        A
        <button use={kit("chip remove")} type="button">
          B
        </button>
      </span>
      <button use={kit("clear")} type="button" class="spar-combobox-clear">
        C
      </button>
      <span use={kit("combobox status")} class="spar-combobox-status">
        D
      </span>
    </span>
    <span use={pleat("chips")} class={css(Look.Combobox.chips)}>
      <span use={pleat("chip")} class={css(Look.Combobox.chip)}>
        A
        <button use={pleat("chip remove")} type="button" class={css(Look.Combobox.remove)}>
          B
        </button>
      </span>
      <button use={pleat("clear")} type="button" class={css(Look.Combobox.clear)}>
        C
      </button>
      <span use={pleat("combobox status")} class={css(Look.Combobox.status)}>
        D
      </span>
    </span>
    <ul use={kit("menubar")} class="spar-menubar">
      <li>A</li>
    </ul>
    <ul use={pleat("menubar")} class={css(Look.Menubar.bar)}>
      <li>A</li>
    </ul>
    <ul class="spar-toasts" style={{ position: "static" }}>
      <li use={kit("toast")} class="spar-toast" data-tone="problem">
        A
      </li>
    </ul>
    <ul class={css(Look.Toast.list)} style={{ position: "static" }}>
      <li use={pleat("toast")} class={css(Look.Toast.toast)} data-tone="problem">
        A
      </li>
    </ul>
  </div>
)

const FieldTwins = () => (
  <div>
    <div use={kit("field")} class="spar-field">
      <input use={kit("input")} type="text" aria-label="A" />
      <p use={kit("hint")} class="spar-hint">
        A
      </p>
      <p use={kit("problem")} class="spar-problem">
        A
      </p>
    </div>
    <div use={pleat("field")} class={css(Look.Field.root)}>
      <input use={pleat("input")} type="text" aria-label="A" class={css(Look.Field.input)} />
      <p use={pleat("hint")} class={css(Look.Field.hint)}>
        A
      </p>
      <p use={pleat("problem")} class={css(Look.Field.problem)}>
        A
      </p>
    </div>
    <div class="spar-field">
      <input use={kit("invalid")} type="text" aria-label="A" aria-invalid={true} />
      <select use={kit("select")} aria-label="A">
        <option>A</option>
      </select>
      <label use={kit("check")} class="spar-check">
        <input use={kit("box")} type="checkbox" />A
      </label>
    </div>
    <div class={css(Look.Field.root)}>
      <input
        use={pleat("invalid")}
        type="text"
        aria-label="A"
        aria-invalid={true}
        class={css(Look.Field.input)}
      />
      <select use={pleat("select")} aria-label="A" class={css(Look.Field.input)}>
        <option>A</option>
      </select>
      <label use={pleat("check")} class={css(Look.Field.check)}>
        <input use={pleat("box")} type="checkbox" class={css(Look.Field.box)} />A
      </label>
    </div>
    <input use={kit("combobox")} class="spar-combobox" aria-label="A" />
    <input use={pleat("combobox")} class={css(Look.Combobox.input)} aria-label="A" />
    <fieldset use={kit("fieldset")} class="spar-fieldset">
      <legend use={kit("legend")}>A</legend>
    </fieldset>
    <fieldset use={pleat("fieldset")} class={css(Look.Fieldset.root)}>
      <legend use={pleat("legend")} class={css(Look.Fieldset.legend)}>
        A
      </legend>
    </fieldset>
    <label use={kit("drop")} class="spar-drop spar-drop-over">
      A
    </label>
    <label use={pleat("drop")} class={css(Look.FileDrop.zone)} data-over="">
      A
    </label>
    <span use={kit("slot")} class="spar-otp-slot spar-otp-here">
      1
    </span>
    <span use={pleat("slot")} class={css(Look.OTPField.slot, Look.OTPField.here)}>
      1
    </span>
  </div>
)

const PageTwins = () => (
  <div>
    <div class="spar-tabs">
      <div use={kit("tablist")} role="tablist">
        <button use={kit("tab")} role="tab" aria-selected={false}>
          A
        </button>
        <button use={kit("tab on")} role="tab" aria-selected={true}>
          A
        </button>
      </div>
    </div>
    <div>
      <div use={pleat("tablist")} role="tablist" class={css(Look.Tabs.list)}>
        <button use={pleat("tab")} role="tab" aria-selected={false} class={css(Look.Tabs.tab)}>
          A
        </button>
        <button use={pleat("tab on")} role="tab" aria-selected={true} class={css(Look.Tabs.tab)}>
          A
        </button>
      </div>
    </div>
    <div use={kit("section")} class="spar-accordion-section">
      <h3 use={kit("section heading")}>
        <button use={kit("header")} aria-expanded={true}>
          A
        </button>
      </h3>
    </div>
    <div use={pleat("section")} class={css(Look.Accordion.section)}>
      <h3 use={pleat("section heading")} class={css(Look.Accordion.heading)}>
        <button use={pleat("header")} aria-expanded={true} class={css(Look.Accordion.header)}>
          A
        </button>
      </h3>
    </div>
    <div class="spar-collapsible">
      <button use={kit("collapsible")} aria-expanded={false}>
        A
      </button>
    </div>
    <div>
      <button
        use={pleat("collapsible")}
        aria-expanded={false}
        class={css(Look.Collapsible.trigger)}
      >
        A
      </button>
    </div>
    <div use={kit("toolbar")} class="spar-toolbar">
      A
    </div>
    <div use={pleat("toolbar")} class={css(Look.Toolbar.bar)}>
      A
    </div>
    <div use={kit("track")} class="spar-progress" data-state="waiting">
      <div use={kit("bar")} class="spar-progress-bar" />
    </div>
    <div use={pleat("track")} class={css(Look.Progress.root)} data-state="waiting">
      <div use={pleat("bar")} class={css(Look.Progress.bar)} />
    </div>
    <span use={kit("avatar")} class="spar-avatar">
      A
    </span>
    <span use={pleat("avatar")} class={css(Look.Avatar.root)}>
      A
    </span>
    <div class="spar-calendar">
      <table>
        <tbody>
          <tr>
            <td aria-selected={true} role="gridcell">
              <button use={kit("day")} class="spar-day">
                1
              </button>
            </td>
            <td>
              <button use={kit("day outside")} class="spar-day spar-day-outside">
                2
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class={css(Look.Calendar.root)}>
      <table class={css(Look.Calendar.grid)}>
        <tbody>
          <tr>
            <td aria-selected={true} role="gridcell" class={css(Look.Calendar.cell)}>
              <button use={pleat("day")} class={css(Look.Calendar.day)}>
                1
              </button>
            </td>
            <td class={css(Look.Calendar.cell)}>
              <button use={pleat("day outside")} class={css(Look.Calendar.day)} data-outside="">
                2
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="spar-table">
      <table>
        <thead>
          <tr>
            <th use={kit("column")} data-kind="number" aria-sort="ascending">
              <button use={kit("sort")}>A</button>
            </th>
          </tr>
        </thead>
      </table>
    </div>
    <div class={css(Look.Table.region)}>
      <table class={css(Look.Table.table)}>
        <thead>
          <tr>
            <th
              use={pleat("column")}
              data-kind="number"
              aria-sort="ascending"
              class={css(Look.Table.header)}
            >
              <button use={pleat("sort")} class={css(Look.Table.sort)}>
                A
              </button>
            </th>
          </tr>
        </thead>
      </table>
    </div>
    <div use={kit("scroll")} class="spar-scroll">
      A
    </div>
    <div use={pleat("scroll")} class={css(Look.ScrollArea.root)}>
      A
    </div>
    <div use={kit("separator")} class="spar-separator" aria-orientation="horizontal" />
    <div use={pleat("separator")} class={css(Look.Separator.root)} aria-orientation="horizontal" />
    <nav class="spar-nav" aria-label="Kit">
      <ul use={kit("nav")}>
        <li>
          <ul use={kit("nav panel")} class="spar-nav-links" style={{ position: "static" }}>
            <li>
              <a use={kit("nav link")} href="#a">
                A
              </a>
            </li>
          </ul>
        </li>
      </ul>
    </nav>
    <nav aria-label="Pleat">
      <ul use={pleat("nav")} class={css(Look.NavigationMenu.list)}>
        <li class={css(Look.NavigationMenu.item)}>
          <ul
            use={pleat("nav panel")}
            class={css(Look.NavigationMenu.panel)}
            style={{ position: "static" }}
          >
            <li>
              <a use={pleat("nav link")} href="#a" class={css(Look.NavigationMenu.link)}>
                A
              </a>
            </li>
          </ul>
        </li>
      </ul>
    </nav>
    <nav class="spar-pagination" aria-label="Kit pages">
      <ol use={kit("pages")}>
        <li>
          <button use={kit("page")} class="spar-button spar-quiet" aria-current="page">
            1
          </button>
        </li>
      </ol>
    </nav>
    <nav aria-label="Pleat pages">
      <ol use={pleat("pages")} class={css(Look.Pagination.list)}>
        <li>
          <button use={pleat("page")} class={css(Look.Pagination.step)} aria-current="page">
            1
          </button>
        </li>
      </ol>
    </nav>
  </div>
)

const NotesPanel = pipe(
  Effect.fn("NotesPanel")(
    function* ({ popover }: { readonly popover: Headless.Popover.Popover }) {
      return { popup: yield* Headless.Popover.popup(popover, { label: "Notes" }) }
    },
    Effect.map(({ popup }) => (
      <aside use={popup} class={css(Look.Popover.popup)}>
        Kept for later
      </aside>
    )),
    Props.of({ popover: Headless.Popover.Popover }),
  ),
  View.portal,
)

export const PleatStory = Effect.fn("PleatStory")(
  function* () {
    const popover = yield* Headless.Popover.make({ open: null })

    return { popover, open: popover.open }
  },
  Effect.map(
    View.of((props) => (
      <section>
        <h1>Pleat</h1>
        <button use={props.popover.trigger} class={css(Look.Popover.trigger)}>
          Notes
        </button>
        {props.open ? <NotesPanel popover={props.popover} /> : null}
      </section>
    )),
  ),
)

export const TwinsStory = Effect.fn("TwinsStory")(
  function* () {
    return yield* Effect.succeed({ text: "Twins" })
  },
  Effect.map((props) => (
    <section>
      <h1>{props.text}</h1>
      <div aria-hidden="true" inert={true}>
        <ButtonTwins />
        <SurfaceTwins />
        <FieldTwins />
        <PageTwins />
      </div>
    </section>
  )),
)
