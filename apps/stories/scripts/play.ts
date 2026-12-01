import { Schema } from "effect"
import { engine, launch } from "@spar/browsers"
import type { Browser, Locator, Page } from "playwright"

type Size = { readonly name: string; readonly width: number; readonly height: number }

type Story = {
  readonly path: string
  readonly title: string
  readonly play: (page: Page) => Promise<void>
}

const root = new URL("..", import.meta.url).pathname

const sizes: ReadonlyArray<Size> = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "desktop", width: 1280, height: 900 },
]

const Audit = Schema.Struct({
  violations: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      help: Schema.String,
      nodes: Schema.Array(Schema.Struct({ html: Schema.String })),
    }),
  ),
})

const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch: async (request) => {
    const path = new URL(request.url).pathname
    const file = Bun.file(`${root}dist${path}`)

    return (await file.exists()) && !path.endsWith("/")
      ? new Response(file)
      : new Response(Bun.file(`${root}dist/index.html`))
  },
})

const shows = (page: Page, label: string, text: string): Promise<void> =>
  page.getByLabel(label, { exact: true }).filter({ hasText: text }).waitFor({ timeout: 5000 })

const retype = async (box: Locator, text: string): Promise<void> => {
  await box.focus()
  await box.press("ControlOrMeta+a")
  await box.pressSequentially(text)
}

const focusIsOn = (page: Page, name: string): Promise<unknown> =>
  page.waitForFunction((expected) => document.activeElement?.textContent?.trim() === expected, name)

const dayHasFocus = (page: Page, name: string): Promise<unknown> =>
  page.waitForFunction(
    (expected) => document.activeElement?.getAttribute("aria-label") === expected,
    name,
  )

const inked = (page: Page, x: number, expected: boolean): Promise<unknown> =>
  page.waitForFunction(
    (looked) => {
      const canvas = document.querySelector("canvas")
      const ink = canvas?.getContext("2d")?.getImageData(looked.x, 25, 1, 1).data[3]

      return (ink === 255) === looked.expected && ink !== undefined
    },
    { x, expected },
    { timeout: 5000 },
  )

const compared = [
  "color",
  "background-color",
  "border-top-width",
  "border-top-style",
  "border-top-color",
  "border-bottom-width",
  "border-bottom-style",
  "border-bottom-color",
  "border-top-left-radius",
  "border-bottom-right-radius",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "min-height",
  "width",
  "height",
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "display",
  "row-gap",
  "column-gap",
  "align-items",
  "justify-content",
  "justify-items",
  "box-sizing",
  "box-shadow",
  "overflow-x",
  "overflow-y",
  "text-align",
  "cursor",
  "opacity",
  "outline-width",
  "outline-style",
  "list-style-type",
  "border-collapse",
  "text-decoration-line",
  "font-variant-numeric",
  "pointer-events",
]

const twinsAgree = async (page: Page): Promise<void> => {
  const differing = await page.evaluate((properties) => {
    const looked = (node: Element) => {
      const own = getComputedStyle(node)
      const before = getComputedStyle(node, "::before")
      const after = getComputedStyle(node, "::after")

      return [
        ...properties.map((name) => [name, own.getPropertyValue(name)]),
        ["before", before.content],
        ["after", after.content],
      ]
    }
    const kits = [...document.querySelectorAll('[data-side-of="kit"]')]

    return kits.flatMap((node) => {
      const name = node.getAttribute("data-twin")
      const twin = document.querySelector(`[data-side-of="pleat"][data-twin="${name}"]`)
      if (twin === null) return [`${name} has no twin`]

      const theirs = new Map(looked(twin).map(([key = "", value = ""]) => [key, value]))

      return looked(node).flatMap(([key = "", value = ""]) =>
        theirs.get(key) === value
          ? []
          : [`${name}: ${key} is ${value} in the kit, ${theirs.get(key)} in Pleat`],
      )
    })
  }, compared)
  const count = await page.locator('[data-side-of="kit"]').count()

  if (count < 50) throw new Error(`Only ${count} twins were found`)
  if (differing.length > 0) throw new Error(differing.join("\n"))
}

const putBack = (
  control: Locator,
  property: "checked" | "value",
  expected: string | boolean,
): Promise<unknown> =>
  control.evaluate(
    (node, held) =>
      new Promise<void>((resolve, reject) => {
        const until = performance.now() + 2000
        const look = (): void => {
          if (Reflect.get(node, held.property) === held.expected) return resolve()
          if (performance.now() > until)
            return reject(new Error(`${held.property} was not put back`))

          requestAnimationFrame(look)
        }

        look()
      }),
    { property, expected },
  )

const staysOnScreen = async (
  page: Page,
  role: "tooltip" | "dialog" | "listbox" | "menu",
): Promise<void> => {
  await page.getByRole(role).waitFor()
  await page
    .waitForFunction(
      (name) => {
        const box = document.querySelector(`[role=${name}]`)?.getBoundingClientRect()

        return box !== undefined && box.top >= 0 && box.bottom <= window.innerHeight
      },
      role,
      { timeout: 2000 },
    )
    .catch(() => null)

  const box = await page.getByRole(role).boundingBox()
  const view = page.viewportSize()
  if (box === null || view === null) throw new Error(`The ${role} has no place on the page`)
  if (box.x < 0 || box.x + box.width > view.width) {
    throw new Error(`The ${role} runs off the side: ${box.x} to ${box.x + box.width}`)
  }
  if (box.y < 0 || box.y + box.height > view.height) {
    throw new Error(`The ${role} runs off the top or bottom: ${box.y} to ${box.y + box.height}`)
  }
}

const optionIsInView = (page: Page, name: string): Promise<unknown> =>
  page.waitForFunction((expected) => {
    const list = document.querySelector('[role="listbox"]')?.getBoundingClientRect()
    const option = document.activeElement
    const box = option?.getBoundingClientRect()
    if (list === undefined || box === undefined) return false
    if (option?.textContent?.trim() !== expected) return false

    return box.top >= list.top - 1 && box.bottom <= list.bottom + 1
  }, name)

const optionHasFocus = (page: Page, name: string): Promise<unknown> =>
  page.waitForFunction((expected) => {
    const active = document.activeElement
    if (active?.getAttribute("role") !== "option") return false

    return active.textContent.trim() === expected
  }, name)

const stories: ReadonlyArray<Story> = [
  {
    path: "/collapsible",
    title: "Collapsible",
    play: async (page) => {
      await page.getByRole("button", { name: "When does it ship?" }).press("Enter")
      await page.getByText("Orders leave the warehouse every weekday.").waitFor()
    },
  },
  {
    path: "/menubar",
    title: "Menubar",
    play: async (page) => {
      await page.getByRole("menuitem", { name: "File" }).focus()
      await page.keyboard.press("ArrowDown")
      await focusIsOn(page, "New")
      await staysOnScreen(page, "menu")
      await page.keyboard.press("ArrowRight")
      await focusIsOn(page, "Undo")
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Enter")
      await shows(page, "Last choice", "Redo")
      await page.getByRole("menuitem", { name: "File" }).click()
      await page.getByRole("menuitem", { name: "Edit" }).hover()
      await page.getByRole("menuitem", { name: "Undo" }).waitFor()
    },
  },
  {
    path: "/drawer",
    title: "Drawer",
    play: async (page) => {
      await page.getByRole("button", { name: "Show filters" }).click()
      await page.getByRole("dialog", { name: "Filters" }).waitFor()
      await staysOnScreen(page, "dialog")

      const box = await page.getByRole("heading", { name: "Filters" }).boundingBox()
      if (box === null) throw new Error("The drawer's heading has no place on the page")

      await page.mouse.move(box.x + 20, box.y + 10)
      await page.mouse.down()
      await page.mouse.move(box.x + 20, box.y + 60, { steps: 4 })
      await page.mouse.move(box.x + 20, box.y + 130, { steps: 4 })
      await page.mouse.up()
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await page.getByRole("button", { name: "Show filters" }).click()
      await page.getByRole("dialog", { name: "Filters" }).waitFor()
    },
  },
  {
    path: "/preview-card",
    title: "Preview card",
    play: async (page) => {
      await page.getByRole("link", { name: "The testing report" }).hover()
      await page.getByText("Forty pages on how the kit is tested").waitFor()
      await page.keyboard.press("Escape")
      await page.getByText("Forty pages on how the kit is tested").waitFor({ state: "detached" })
      await page.getByRole("link", { name: "The testing report" }).focus()
      await page.getByText("Forty pages on how the kit is tested").waitFor()
    },
  },
  {
    path: "/range-calendar",
    title: "Range calendar",
    play: async (page) => {
      await page.getByRole("button", { name: "Tuesday, November 17, 2026" }).click()
      await page.getByRole("button", { name: "Thursday, November 19, 2026" }).hover()
      await page.locator('[aria-selected="true"]', { hasText: "18" }).waitFor()
      await page.getByRole("button", { name: "Thursday, November 19, 2026" }).click()
      await shows(page, "Dates", "2026-11-17 to 2026-11-19")
    },
  },
  {
    path: "/direction",
    title: "Direction",
    play: async (page) => {
      await page.getByRole("button", { name: "Small" }).focus()
      await page.keyboard.press("ArrowLeft")
      await focusIsOn(page, "Medium")
    },
  },
  {
    path: "/meter",
    title: "Meter",
    play: async (page) => {
      await page.locator('[role="meter"][aria-valuenow="30"]').waitFor()
    },
  },
  {
    path: "/separator",
    title: "Separator",
    play: async (page) => {
      await page.getByRole("separator").waitFor()
    },
  },
  {
    path: "/field",
    title: "Field and input",
    play: async (page) => {
      await page.getByRole("textbox", { name: "Nickname" }).fill("a")
      await page.getByText("Two letters or more").waitFor()
      await page.getByRole("textbox", { name: "Nickname" }).fill("ab")
      await page.getByText("Two letters or more").waitFor({ state: "detached" })
    },
  },
  {
    path: "/fieldset",
    title: "Fieldset",
    play: async (page) => {
      await page.getByRole("button", { name: "Lock or unlock" }).click()
      await page.locator("#company:disabled").waitFor()
    },
  },
  {
    path: "/form",
    title: "Form",
    play: async (page) => {
      await page.getByRole("button", { name: "Save account" }).click()
      await page.locator("#email:focus").waitFor()
      await page.getByRole("textbox", { name: "Email" }).fill("ada@example.com")
      await page.keyboard.press("Enter")
      await page.locator("#city:focus").waitFor()
      await page.keyboard.type("London")
      await page.keyboard.press("Enter")
      await shows(page, "Saved", "your account")
    },
  },
  {
    path: "/checkbox-group",
    title: "Checkbox group",
    play: async (page) => {
      await page.getByRole("checkbox", { name: "Olives" }).check()
      await shows(page, "Picked", "basil, olives")
      await page.getByRole("checkbox", { name: "All toppings" }).click()
      await shows(page, "Picked", "basil, capers, olives")
    },
  },
  {
    path: "/otp-field",
    title: "One-time code",
    play: async (page) => {
      await page.getByRole("textbox", { name: "Code from the app" }).click()
      await page.keyboard.type("12x34")
      await page.getByText("4 of 6 characters").waitFor()
      await page.keyboard.press("Backspace")
      await page.keyboard.type("956")
      await shows(page, "Given", "123956")
    },
  },
  {
    path: "/date-field",
    title: "Date field",
    play: async (page) => {
      await page.getByRole("textbox", { name: "Born" }).fill("31/02/2026")
      await page.keyboard.press("Tab")
      await page.getByText("Write the date as dd/mm/yyyy").waitFor()
      await page.getByRole("textbox", { name: "Born" }).fill("3/2/2026")
      await page.keyboard.press("Enter")
      await shows(page, "Kept", "2026-02-03")
    },
  },
  {
    path: "/autocomplete",
    title: "Autocomplete",
    play: async (page) => {
      await page.getByRole("combobox", { name: "City" }).pressSequentially("pa")
      await staysOnScreen(page, "listbox")
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Enter")
      await shows(page, "Chosen", "Parma")
      await page.getByRole("combobox", { name: "City" }).fill("Pisa")
      await shows(page, "Chosen", "Pisa")
    },
  },
  {
    path: "/virtual-list",
    title: "Virtual list",
    play: async (page) => {
      await page.getByText("Person 1", { exact: true }).waitFor()
      await page.getByRole("region", { name: "People" }).focus()
      await page.keyboard.press("End")
      await page.getByText("Person 10000", { exact: true }).waitFor()

      const drawn = await page.locator(".spar-virtual li").count()
      if (drawn > 60) throw new Error(`The list draws ${drawn} rows at once`)

      await page.keyboard.press("Home")
      await page.getByText("Person 1", { exact: true }).waitFor()
    },
  },
  {
    path: "/table",
    title: "Table",
    play: async (page) => {
      const first = page.locator("tbody tr").first()

      await page.getByRole("button", { name: "Count" }).click()
      await first.filter({ hasText: "Apples" }).waitFor()
      await page.getByRole("button", { name: "Count" }).press("Enter")
      await first.filter({ hasText: "Figs" }).waitFor()
      await page.locator('th[aria-sort="descending"]', { hasText: "Count" }).waitFor()
    },
  },
  {
    path: "/file-drop",
    title: "File drop",
    play: async (page) => {
      await page.getByLabel("Pictures").setInputFiles([
        { name: "a.png", mimeType: "image/png", buffer: Buffer.from("a") },
        { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("b") },
      ])
      await shows(page, "Taken", "a.png")
      await page.getByText("Not accepted: notes.txt").waitFor()
    },
  },
  {
    path: "/date-range-picker",
    title: "Date range picker",
    play: async (page) => {
      await page.getByRole("button", { name: /^Stay/ }).click()
      await dayHasFocus(page, "Tuesday, November 10, 2026")
      await staysOnScreen(page, "dialog")
      await page.keyboard.press("ArrowDown")
      await dayHasFocus(page, "Tuesday, November 17, 2026")
      await page.keyboard.press("Enter")
      await page.keyboard.press("ArrowRight")
      await dayHasFocus(page, "Wednesday, November 18, 2026")
      await page.keyboard.press("Enter")
      await shows(page, "Dates", "2026-11-17 to 2026-11-18")
      await page.getByRole("button", { name: /^Stay/ }).click()
      await page.getByRole("grid").waitFor()
    },
  },
  {
    path: "/host",
    title: "Host",
    play: async (page) => {
      await inked(page, 15, true)
      await inked(page, 75, false)
      await page.getByRole("button", { name: "Move" }).click()
      await inked(page, 75, true)
      await inked(page, 15, false)
      await page.getByRole("button", { name: "Show or hide" }).click()
      await page.getByRole("img", { name: "A square" }).waitFor({ state: "detached" })
      await page.getByRole("button", { name: "Move" }).click()
      await page.getByRole("button", { name: "Show or hide" }).click()
      await inked(page, 135, true)
      await inked(page, 75, false)
    },
  },
  {
    path: "/full-menu",
    title: "Full menu",
    play: async (page) => {
      const file = page.getByRole("button", { name: "File" })

      await file.click()
      await focusIsOn(page, "Open")
      await page.keyboard.type("sha")
      await focusIsOn(page, "Share")
      await page.keyboard.press("ArrowRight")
      await focusIsOn(page, "By mail")
      await page.getByRole("menu", { name: "Share" }).waitFor()
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Enter")
      await shows(page, "Last choice", "By link")
      await page.getByRole("menu").waitFor({ state: "detached" })
      await file.click()
      await page.getByRole("menuitem", { name: "Share" }).hover()
      await page.getByRole("menuitem", { name: "By mail" }).click()
      await shows(page, "Last choice", "By mail")
      await page.getByRole("menu").waitFor({ state: "detached" })
      await file.click()
      await page.getByRole("menuitemcheckbox", { name: "Wrap lines" }).click()
      await page.getByRole("menuitemcheckbox", { name: "Wrap lines", checked: true }).waitFor()
      await page.getByRole("menuitemradio", { name: "Large" }).click()
      await page.getByRole("menuitemradio", { name: "Large", checked: true }).waitFor()
      await page.getByRole("menuitem", { name: "Share" }).click()
      await page.getByRole("menuitem", { name: "By link" }).waitFor()
    },
  },
  {
    path: "/pleat",
    title: "Pleat",
    play: async (page) => {
      const notes = page.getByRole("button", { name: "Notes" })

      await notes.click()
      await page.getByRole("dialog", { name: "Notes" }).waitFor()
      await staysOnScreen(page, "dialog")
      await page.keyboard.press("Escape")
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await notes.click()
      await page.getByRole("dialog", { name: "Notes" }).waitFor()
    },
  },
  {
    path: "/twins",
    title: "Twins",
    play: async (page) => {
      await twinsAgree(page)
      await page.emulateMedia({ colorScheme: "dark" })
      await twinsAgree(page)
      await page.emulateMedia({ colorScheme: "light" })
    },
  },
  {
    path: "/channels",
    title: "Channels",
    play: async (page) => {
      await page.getByRole("button", { name: "Send a room" }).click()
      await shows(page, "Sent by this tab", "rooms: a room")
      await page.getByRole("button", { name: "Send a change" }).click()
      await shows(page, "Sent by this tab", "rooms: a room, changes: a change")
      await shows(page, "Waiting", "0")

      const other = await page.context().newPage()

      await other.goto(page.url())
      await Array.from({ length: 20 }, (_, index) => index + 2).reduce(
        (before, changes) =>
          before.then(async () => {
            await other.getByRole("button", { name: "Send a change" }).click()
            await shows(
              page,
              "Sent by this tab",
              `rooms: a room${", changes: a change".repeat(changes)}`,
            )
          }),
        Promise.resolve(),
      )
      await shows(other, "Waiting", "0")
      await page.goto("about:blank")
      await other.getByRole("button", { name: "Send a room" }).click()
      await shows(other, "Sent by this tab", "rooms: a room")
      await page.goto(other.url())
      await page.getByRole("heading", { name: "Channels" }).waitFor()
      await page.addScriptTag({ path: Bun.resolveSync("axe-core/axe.min.js", root) })
      await other.close()
    },
  },
  {
    path: "/headless",
    title: "Headless",
    play: async (page) => {
      const trigger = page.getByRole("button", { name: "Notes" })

      await trigger.click()
      await page.getByRole("dialog", { name: "Notes" }).waitFor()
      await staysOnScreen(page, "dialog")
      await page.keyboard.press("Escape")
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await focusIsOn(page, "Notes")
      await trigger.press("Enter")
      await page.getByRole("dialog", { name: "Notes" }).waitFor()
    },
  },
  {
    path: "/controlled",
    title: "Controlled",
    play: async (page) => {
      await page.getByRole("button", { name: "Held open" }).click()
      await page.getByRole("dialog", { name: "Held open" }).waitFor()
      await page.keyboard.press("Escape")
      await shows(page, "Last asked", "false escape")
      await page.getByRole("dialog", { name: "Held open" }).waitFor()
      await page.getByRole("checkbox", { name: "May close" }).check()
      await shows(page, "Last asked", "false outside")
      await page.keyboard.press("Escape")
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await page.getByRole("checkbox", { name: "Box" }).click()
      await putBack(page.getByRole("checkbox", { name: "Box" }), "checked", false)
      await page.getByRole("radio", { name: "Letter B" }).click()
      await putBack(page.getByRole("radio", { name: "Letter B" }), "checked", false)
      await putBack(page.getByRole("radio", { name: "Letter A" }), "checked", true)
      await page.getByRole("combobox", { name: "Size" }).selectOption("l")
      await putBack(page.getByRole("combobox", { name: "Size" }), "value", "s")
      await page.getByRole("slider", { name: "Level" }).press("ArrowRight")
      await putBack(page.getByRole("slider", { name: "Level" }), "value", "3")
      await page.getByText("Details", { exact: true }).click()
      await page.getByText("Never shown.").waitFor({ state: "hidden" })
      await shows(page, "Last asked", "a control")
    },
  },
  {
    path: "/context-menu",
    title: "Context menu",
    play: async (page) => {
      const area = page.getByRole("group", { name: "File actions" })

      await area.click({ button: "right", position: { x: 20, y: 10 } })
      await page.getByRole("menu", { name: "File actions" }).waitFor()
      await staysOnScreen(page, "menu")
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Enter")
      await shows(page, "Last choice", "Rename")
      await area.focus()
      await area.dispatchEvent("contextmenu", { clientX: 0, clientY: 0 })
      await page.getByRole("menu").waitFor()
      await page.keyboard.press("Escape")
      await page.getByRole("menu").waitFor({ state: "detached" })
      await area.click({ button: "right" })
      await page.getByRole("menuitem", { name: "Open" }).waitFor()
    },
  },
  {
    path: "/navigation-menu",
    title: "Navigation menu",
    play: async (page) => {
      await page.getByRole("button", { name: "Docs" }).focus()
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Tab")
      await focusIsOn(page, "Guides")
      await page.keyboard.press("Enter")
      await shows(page, "Last followed", "Guides")
      await page.getByRole("button", { name: "Docs" }).click()
      await page.getByRole("link", { name: "Reference" }).waitFor()
      await page.getByRole("button", { name: "More" }).click()
      await page.getByRole("link", { name: "Reference" }).waitFor({ state: "hidden" })
    },
  },
  {
    path: "/toolbar",
    title: "Toolbar",
    play: async (page) => {
      await page.getByRole("button", { name: "Bold" }).click()
      await page.getByRole("button", { name: "Bold", pressed: true }).waitFor()
      await page.keyboard.press("ArrowRight")
      await focusIsOn(page, "Undo")
      await page.keyboard.press("End")
      await page.keyboard.press("Enter")
      await shows(page, "Last used", "Redo")
    },
  },
  {
    path: "/scroll-area",
    title: "Scroll area",
    play: async (page) => {
      await page.getByRole("region", { name: "Notes" }).focus()
      await page.keyboard.press("PageDown")
      await page.waitForFunction(
        () => (document.querySelector('[aria-label="Notes"]')?.scrollTop ?? 0) > 0,
      )
    },
  },
  {
    path: "/number-field",
    title: "Number field",
    play: async (page) => {
      await page.getByRole("spinbutton", { name: "Seats" }).press("ArrowUp")
      await shows(page, "Ordered", "3 seats")
      await page.getByRole("button", { name: "Less Seats" }).click()
      await shows(page, "Ordered", "2 seats")
      await page.getByRole("spinbutton", { name: "Seats" }).press("End")
      await shows(page, "Ordered", "12 seats")
    },
  },
  {
    path: "/toggle",
    title: "Toggle",
    play: async (page) => {
      await page.getByRole("button", { name: "Bold" }).press("Enter")
      await page.getByRole("button", { name: "Bold", pressed: true }).waitFor()
      await shows(page, "Weight", "bold")
    },
  },
  {
    path: "/toggle-group",
    title: "Toggle group",
    play: async (page) => {
      await page.getByRole("button", { name: "Bold" }).focus()
      await page.keyboard.press("ArrowRight")
      await focusIsOn(page, "Italic")
      await page.keyboard.press("Enter")
      await shows(page, "On", "bold, italic")
      await page.getByRole("button", { name: "Bold" }).click()
      await page
        .getByLabel("On", { exact: true })
        .filter({ hasText: /^italic$/ })
        .waitFor()
    },
  },
  {
    path: "/progress",
    title: "Progress",
    play: async (page) => {
      await page.getByRole("button", { name: "Copy two more" }).click()
      await page.locator('[role="progressbar"][aria-valuenow="4"]').waitFor()
    },
  },
  {
    path: "/avatar",
    title: "Avatar",
    play: async (page) => {
      await page.getByRole("img", { name: "Ada Lovelace" }).getByText("AL").waitFor()
      await page.getByRole("img", { name: "Grace Hopper" }).getByText("GH").waitFor()
    },
  },
  {
    path: "/breadcrumb",
    title: "Breadcrumb",
    play: async (page) => {
      await page.getByRole("link", { name: "Projects" }).click()
      await shows(page, "Last followed", "Projects")
      await page.locator('[aria-current="page"]', { hasText: "Spar" }).waitFor()
    },
  },
  {
    path: "/pagination",
    title: "Pagination",
    play: async (page) => {
      await page.getByRole("button", { name: "Next" }).click()
      await page
        .getByRole("button", { name: "Page 6" })
        .and(page.locator('[aria-current="page"]'))
        .waitFor()
      await page.getByRole("button", { name: "Page 12" }).click()
      await shows(page, "Showing page", "12")
    },
  },
  {
    path: "/controls",
    title: "Form controls",
    play: async (page) => {
      await page.getByRole("button", { name: "Save profile" }).click()
      await page.getByText("Enter a name").waitFor()
      await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
      await page.getByRole("combobox", { name: "Plan" }).selectOption("free")
      await page.getByRole("checkbox", { name: "Send me news" }).check()
      await page.getByRole("textbox", { name: "Name" }).press("Enter")
      await shows(page, "Last saved", "Ada Lovelace on the free plan")
      await page.getByRole("switch", { name: "Compact layout" }).click()
      await page.getByRole("switch", { name: "Compact layout", checked: true }).waitFor()
    },
  },
  {
    path: "/tabs",
    title: "Tabs",
    play: async (page) => {
      await page.getByRole("tab", { name: "Overview" }).focus()
      await page.keyboard.press("ArrowRight")
      await page.getByRole("tab", { name: "Members", selected: true }).waitFor()
      await page.getByText("Who is on it.").waitFor()
      await page.keyboard.press("End")
      await page.getByRole("tab", { name: "Billing", selected: true }).waitFor()
      await page.keyboard.press("Home")
      await page.getByRole("tab", { name: "Overview", selected: true }).waitFor()
    },
  },
  {
    path: "/radio-group",
    title: "Radio group",
    play: async (page) => {
      await page.getByRole("button", { name: "Order" }).click()
      await page.getByText("Pick a speed").waitFor()
      await page.getByRole("radio", { name: "Standard" }).focus()
      await page.keyboard.press("ArrowDown")
      await page.getByRole("radio", { name: "Express", checked: true }).waitFor()
      await page.keyboard.press("ArrowDown")
      await page.getByRole("radio", { name: "Pick up", checked: true }).waitFor()
      await page.getByRole("radio", { name: "Express" }).click()
      await page.getByRole("button", { name: "Order" }).click()
      await shows(page, "Last order", "express")
    },
  },
  {
    path: "/accordion",
    title: "Accordion",
    play: async (page) => {
      await page.getByRole("button", { name: "Billing" }).click()
      await page.getByRole("region", { name: "Billing" }).waitFor()
      await page.keyboard.press("ArrowDown")
      await focusIsOn(page, "Access")
      await page.keyboard.press("Enter")
      await page.getByRole("region", { name: "Access" }).waitFor()
      await page.getByRole("region", { name: "Billing" }).waitFor({ state: "detached" })
      await page.keyboard.press("End")
      await focusIsOn(page, "Your data")
      await page.keyboard.press("Space")
      await page.getByText("Export it at any time.").waitFor()
    },
  },
  {
    path: "/menu",
    title: "Menu",
    play: async (page) => {
      await page.getByRole("button", { name: "More actions" }).click()
      await page.getByRole("menu", { name: "More actions" }).waitFor()
      await focusIsOn(page, "Rename")
      await page.keyboard.press("ArrowDown")
      await focusIsOn(page, "Duplicate")
      await page.keyboard.press("Enter")
      await shows(page, "Last choice", "Duplicate")
      await page.getByRole("menu").waitFor({ state: "detached" })
      await focusIsOn(page, "More actions")
      await page.getByRole("button", { name: "More actions" }).click()
      await page.getByRole("menu").waitFor()
      await page.keyboard.press("Escape")
      await page.getByRole("menu").waitFor({ state: "detached" })
      await page.getByRole("button", { name: "More actions" }).focus()
      await page.keyboard.press("Enter")
      await page.getByRole("menu").waitFor()
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Enter")
      await shows(page, "Last choice", "Archive")
      await page.getByRole("button", { name: "More actions" }).click()
      await page.getByRole("menu").waitFor()
    },
  },
  {
    path: "/dialog",
    title: "Dialog",
    play: async (page) => {
      await page.getByRole("button", { name: "Open details" }).click()
      await page.getByRole("dialog", { name: "Project details" }).waitFor()
      await focusIsOn(page, "Close")
      await page.keyboard.press("Tab")
      await focusIsOn(page, "Close")
      await page.keyboard.press("Escape")
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await focusIsOn(page, "Open details")
    },
  },
  {
    path: "/alert-dialog",
    title: "Alert dialog",
    play: async (page) => {
      await page.getByRole("button", { name: "Delete project" }).click()
      await page.getByRole("alertdialog", { name: "Delete the project?" }).waitFor()
      await focusIsOn(page, "Keep it")
      await page.keyboard.press("Tab")
      await focusIsOn(page, "Delete it")
      await page.keyboard.press("Tab")
      await focusIsOn(page, "Keep it")
      await page.keyboard.press("Escape")
      await page.getByRole("alertdialog").waitFor({ state: "detached" })
      await focusIsOn(page, "Delete project")
      await shows(page, "Project", "kept")
      await page.keyboard.press("Enter")
      await page.getByRole("button", { name: "Delete it" }).click()
      await shows(page, "Project", "deleted")
      await page.getByRole("button", { name: "Delete project" }).click()
      await page.getByRole("alertdialog").waitFor()
    },
  },
  {
    path: "/slider",
    title: "Slider",
    play: async (page) => {
      await page.getByRole("slider", { name: "Volume" }).focus()
      await page.keyboard.press("ArrowRight")
      await shows(page, "Set to", "35")
      await page.keyboard.press("Home")
      await shows(page, "Set to", "0")
      await page.keyboard.press("End")
      await shows(page, "Set to", "100")
    },
  },
  {
    path: "/toast",
    title: "Toasts",
    play: async (page) => {
      await page.getByRole("button", { name: "Show a notice" }).click()
      await page.getByText("Your changes are saved").waitFor()
      await page.getByRole("button", { name: "Show a problem" }).click()
      await page.getByText("The server could not be reached").waitFor()
      await page.getByRole("button", { name: "Dismiss" }).first().click()
      await page.getByText("Your changes are saved").waitFor({ state: "detached" })
    },
  },
  {
    path: "/tooltip",
    title: "Tooltip",
    play: async (page) => {
      const button = page.getByRole("button", { name: "Delete project" })

      await button.hover()
      await page.getByRole("tooltip").waitFor()
      await page.getByRole("heading", { name: "Tooltip" }).hover()
      await page.getByRole("tooltip").waitFor({ state: "detached" })
      await button.focus()
      await page.getByRole("tooltip").waitFor()
      await page.keyboard.press("Escape")
      await page.getByRole("tooltip").waitFor({ state: "detached" })
      await button.blur()
      await button.focus()
      await page
        .getByRole("button", { name: "Delete project", description: /Removes the project/ })
        .waitFor()
      await staysOnScreen(page, "tooltip")
    },
  },
  {
    path: "/popover",
    title: "Popover",
    play: async (page) => {
      await page.getByRole("button", { name: "Sharing" }).click()
      await page.getByRole("dialog", { name: "Sharing" }).waitFor()
      await staysOnScreen(page, "dialog")
      await page.keyboard.press("Escape")
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await focusIsOn(page, "Share")
      await page.keyboard.press("Enter")
      await page.getByRole("dialog", { name: "Sharing" }).waitFor()
    },
  },
  {
    path: "/calendar-options",
    title: "Calendar options",
    play: async (page) => {
      await page.getByRole("button", { name: "Donnerstag, 12. November 2026" }).first().focus()
      await page.keyboard.press("ArrowUp")
      await dayHasFocus(page, "Dienstag, 10. November 2026")
      await page.keyboard.press("PageDown")
      await dayHasFocus(page, "Donnerstag, 10. Dezember 2026")
      await page.keyboard.press("PageDown")
      await dayHasFocus(page, "Sonntag, 20. Dezember 2026")
      await page.getByRole("button", { name: "Nächster Monat", disabled: true }).waitFor()
      await page.keyboard.press("Enter")
      await shows(page, "The day", "2026-12-20")
      await page.getByRole("button", { name: "Tuesday, November 24, 2026" }).click()
      await page.getByRole("button", { name: "Saturday, November 28, 2026" }).click()
      await shows(page, "The days", "2026-11-02 2026-11-03")
      await page.getByRole("button", { name: "Monday, November 30, 2026" }).click()
      await shows(page, "The days", "2026-11-28 2026-11-30")
      await page.getByRole("button", { name: /^Termin:/ }).click()
      await page.getByRole("dialog", { name: "Termin" }).waitFor()
      await dayHasFocus(page, "Sonntag, 20. Dezember 2026")
      await staysOnScreen(page, "dialog")
    },
  },
  {
    path: "/lists",
    title: "Lists",
    play: async (page) => {
      const grouped = page.getByRole("combobox", { name: "Grouped" })
      const some = page.getByRole("combobox", { name: "Some" })
      const found = page.getByRole("combobox", { name: "Found" })
      const chips = page.getByRole("combobox", { name: "Chips" })

      await grouped.filter({ hasText: "Pick one" }).click()
      await page
        .getByRole("group", { name: "Roots" })
        .getByRole("option", { name: "Beet" })
        .waitFor()
      await page.getByRole("option", { name: "Apricot", disabled: true }).waitFor()
      await page.keyboard.type("be")
      await optionHasFocus(page, "Beet")
      await page.keyboard.press("Enter")
      await shows(page, "Is grouped", "beet")
      await some.click()
      await page.getByRole("option", { name: "Apple" }).click()
      await page.getByRole("option", { name: "Carrot" }).click()
      await shows(page, "Is some", "apple, carrot")
      await page.keyboard.press("Escape")
      await page.getByRole("listbox").waitFor({ state: "detached" })
      await retype(found, "acai")
      await page.getByRole("option", { name: "Açaí" }).click()
      await shows(page, "Is found", "acai")
      await retype(found, "zzz")
      await page.getByText("Nothing like that").waitFor()
      await page.keyboard.press("Escape")
      await chips.focus()
      await page.keyboard.type("car")
      await page.getByRole("option", { name: "Carrot" }).click()
      await shows(page, "Are chips", "apple, carrot")
      await page.getByRole("button", { name: "Remove Apple" }).click()
      await shows(page, "Are chips", "carrot")
      await chips.focus()
      await page.keyboard.press("Backspace")
      await page.getByRole("button", { name: "Remove Carrot" }).waitFor({ state: "detached" })
      await retype(chips, "be")
      await page.getByRole("listbox", { name: "Chips" }).waitFor()
      await staysOnScreen(page, "listbox")
    },
  },
  {
    path: "/listbox",
    title: "Listbox",
    play: async (page) => {
      await page.getByRole("combobox", { name: "Size" }).focus()
      await page.keyboard.press("ArrowDown")
      await page.getByRole("listbox", { name: "Size" }).waitFor()
      await optionHasFocus(page, "Medium")
      await page.keyboard.press("l")
      await optionHasFocus(page, "Large")
      await page.keyboard.press("Enter")
      await page.getByRole("listbox").waitFor({ state: "detached" })
      await shows(page, "Chosen size", "l")
      await page.getByRole("combobox", { name: "Size" }).click()
      await page.getByRole("option", { name: "Small" }).click()
      await shows(page, "Chosen size", "s")
      await page.getByRole("combobox", { name: "Size" }).click()
      await page.getByRole("option", { name: "Large" }).click()
      await shows(page, "Chosen size", "l")
      await page.addStyleTag({
        content: '[role="listbox"] { max-block-size: 60px !important; overflow: auto !important }',
      })
      await page.getByRole("combobox", { name: "Size" }).focus()
      await page.keyboard.press("ArrowDown")
      await page.getByRole("listbox", { name: "Size" }).waitFor()
      await optionIsInView(page, "Large")
      await page.keyboard.press("Escape")
      await page.getByRole("listbox").waitFor({ state: "detached" })
      await page.getByRole("combobox", { name: "Size" }).click()
      await page.getByRole("listbox", { name: "Size" }).waitFor()
      await staysOnScreen(page, "listbox")
    },
  },
  {
    path: "/combobox",
    title: "Combobox",
    play: async (page) => {
      const fruit = page.getByRole("combobox", { name: "Fruit" })
      const typed = async (text: string) => {
        await fruit.focus()
        await page.keyboard.press("ControlOrMeta+a")
        await page.keyboard.type(text)
      }

      await typed("an")
      await page.getByRole("listbox", { name: "Fruit" }).waitFor()
      await page.keyboard.press("ArrowDown")
      await page.getByRole("option", { name: "Mango", selected: true }).waitFor()
      await page.keyboard.press("Enter")
      await page.getByRole("listbox").waitFor({ state: "detached" })
      await shows(page, "Picked fruit", "mango")
      await typed("ap")
      await page.getByRole("option", { name: "Apple" }).click()
      await shows(page, "Picked fruit", "apple")
      await typed("o")
      await page.getByRole("listbox", { name: "Fruit" }).waitFor()
      await staysOnScreen(page, "listbox")
    },
  },
  {
    path: "/calendar",
    title: "Calendar",
    play: async (page) => {
      await page.getByRole("button", { name: "Thursday, November 26, 2026" }).focus()
      await page.keyboard.press("ArrowRight")
      await dayHasFocus(page, "Friday, November 27, 2026")
      await page.keyboard.press("PageDown")
      await page.getByRole("grid", { name: "December 2026" }).waitFor()
      await dayHasFocus(page, "Sunday, December 27, 2026")
      await page.keyboard.press("Enter")
      await shows(page, "Picked day", "2026-12-27")
      await page.getByRole("button", { name: "Previous month" }).click()
      await page.getByRole("button", { name: "Monday, November 2, 2026" }).click()
      await shows(page, "Picked day", "2026-11-02")
    },
  },
  {
    path: "/date-picker",
    title: "Date picker",
    play: async (page) => {
      await page.getByRole("button", { name: "Start: Thursday, November 26, 2026" }).click()
      await page.getByRole("dialog", { name: "Start" }).waitFor()
      await dayHasFocus(page, "Thursday, November 26, 2026")
      await staysOnScreen(page, "dialog")
      await page.keyboard.press("ArrowDown")
      await dayHasFocus(page, "Thursday, December 3, 2026")
      await page.keyboard.press("Enter")
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await shows(page, "Picked start", "2026-12-03")
      await page.getByRole("button", { name: "Start: Thursday, December 3, 2026" }).click()
      await page.keyboard.press("Escape")
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await shows(page, "Picked start", "2026-12-03")
    },
  },
]

const audit = async (page: Page): Promise<ReadonlyArray<string>> => {
  const found = await page.evaluate(async () => {
    const run: unknown = Reflect.get(Reflect.get(globalThis, "axe") ?? {}, "run")

    return typeof run === "function"
      ? run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] })
      : { violations: [{ id: "axe-missing", help: "axe did not load", nodes: [] }] }
  })

  return Schema.decodeUnknownSync(Audit)(found).violations.map(
    (violation) =>
      `${violation.id}: ${violation.help} (${violation.nodes.map((node) => node.html).join(" ")})`,
  )
}

const visit = async (
  browser: Browser,
  size: Size,
  story: Story,
): Promise<ReadonlyArray<string>> => {
  const page = await browser.newPage({ viewport: { width: size.width, height: size.height } })

  await page.goto(`http://127.0.0.1:${server.port}${story.path}`)
  await page.getByRole("heading", { name: story.title }).waitFor()
  await page.addScriptTag({ path: Bun.resolveSync("axe-core/axe.min.js", root) })

  const before = await audit(page)

  await story.play(page)

  const after = await audit(page)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )

  await page.screenshot({ path: `${root}artifacts/${size.name}${story.path}.png` })
  await page.close()

  return [...before, ...after, ...(overflow ? ["the page scrolls sideways"] : [])].map(
    (problem) => `${story.title} at ${size.name}: ${problem}`,
  )
}

const browser = await launch()
const visits = sizes.flatMap((size) => stories.map((story) => ({ size, story })))
const problems = await visits
  .reduce<Promise<ReadonlyArray<string>>>(
    (collected, { size, story }) =>
      collected.then(async (all) => [...all, ...(await visit(browser, size, story))]),
    Promise.resolve([]),
  )
  .finally(async () => {
    await browser.close()
    await server.stop(true)
  })

if (problems.length > 0) {
  console.error([...new Set(problems)].join("\n"))
  process.exit(1)
}

console.log(
  `${stories.length} stories played at ${sizes.length} sizes with no accessibility problems in ${engine()}`,
)
