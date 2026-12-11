import { freePort, launch } from "@spar/browsers"
import type { Locator, Page } from "playwright"

type Box = {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

type Ring = { readonly box: Box; readonly label?: string }

type Shot = {
  readonly file: string
  readonly caption: string
  readonly crop: Box
  readonly rings: ReadonlyArray<Ring>
  readonly devtoolsOpen: boolean
}

type Found = {
  readonly log: string
  readonly recordedState: string
  readonly replayedState: string
  readonly rowsBefore: number
}

type Focus = { readonly area: Locator; readonly rings: ReadonlyArray<Locator | LabelledRing> }

type LabelledRing = { readonly at: Locator | ReadonlyArray<Locator>; readonly label: string }

const each = (at: Locator | ReadonlyArray<Locator>) =>
  "nth" in at ? at.all() : Promise.resolve(at)

type Step = {
  readonly name: string
  readonly caption: string
  readonly act: (page: Page, found: Found) => Promise<Partial<Found> | void>
  readonly focus: (page: Page, found: Found) => Focus
}

type Filmed = { readonly shots: ReadonlyArray<Shot>; readonly found: Found }

const root = new URL("..", import.meta.url).pathname
const film = `${root}artifacts/film/`
const viewport = { width: 1512, height: 900 }
const backendPort = await freePort()
const pagePort = await freePort()
const backend = `http://127.0.0.1:${backendPort}`
const site = `http://127.0.0.1:${pagePort}/`
const storeName = "Basket"

const servers = [
  Bun.spawn(["bun", `${root}scripts/backend.ts`], {
    env: { ...Bun.env, PORT: String(backendPort) },
    stdout: "ignore",
    stderr: "inherit",
  }),
  Bun.spawn(["bun", "run", "dev"], {
    cwd: root,
    env: { ...Bun.env, PORT: String(pagePort), BACKEND: backend },
    stdout: "ignore",
    stderr: "inherit",
  }),
]

const stopServers = () => servers.forEach((server) => server.kill("SIGKILL"))

const answers = (url: string): Promise<boolean> =>
  fetch(url).then(
    () => true,
    () => false,
  )

const waitFor = async (url: string): Promise<void> => {
  if (await answers(url)) return
  await Bun.sleep(100)
  return waitFor(url)
}

const shows = (locator: Locator, text: string | RegExp): Promise<void> =>
  locator.filter({ hasText: text }).first().waitFor({ timeout: 10000 })

const reserve = (page: Page, sku: string) => button(page, `Reserve one ${sku}`).click()

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })

const devtools = (page: Page) => page.keyboard.press("Alt+Shift+D")

const store = (page: Page) => page.getByRole("region", { name: storeName, exact: true })

const stateOf = (page: Page) => store(page).getByLabel(`${storeName} state`).textContent()

const openStores = (page: Page) => button(page, "Stores").last().click()

const rows = (page: Page) => page.locator("[data-moment]")

const newRows = (page: Page, from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => rows(page).nth(from + index))

const app = (page: Page) => page.getByRole("main")

const line = (page: Page, item: "Tea" | "Mug") =>
  page.getByLabel(`${item} left`).locator("xpath=..")

const lines = (page: Page) => [line(page, "Tea"), line(page, "Mug")]

const loaded = async (page: Page, tea: string, mug: string) => {
  await shows(page.getByLabel("Tea left"), new RegExp(`^${tea}$`))
  await shows(page.getByLabel("Mug left"), new RegExp(`^${mug}$`))
}

const noAct = async () => undefined

const steps: ReadonlyArray<Step> = [
  {
    name: "how",
    caption:
      "How it works: the Shopper entity in the tab and the Stock entity on the server talk over one WebSocket. The basket is saved in IndexedDB.",
    act: async (page) => {
      await page.goto(site)
      await loaded(page, "3", "3")
      await button(page, "How it works").click()
      await page.locator("[data-diagram]").waitFor()
    },
    focus: (page) => ({
      area: page.locator("[data-how]"),
      rings: [{ at: page.locator("[data-wire]"), label: "The only link" }],
    }),
  },
  {
    name: "overview",
    caption: "The shop page on the left. Spar's devtools on the right (opened with Alt+Shift+D).",
    act: async (page) => {
      await page.goto(site)
      await loaded(page, "3", "3")
      await devtools(page)
      await page.locator("[data-spar-devtools-sheet]").waitFor()
    },
    focus: (page) => ({
      area: page.locator("body"),
      rings: [
        { at: app(page), label: "The shop" },
        { at: page.locator("[data-spar-devtools-sheet]"), label: "Spar's devtools" },
      ],
    }),
  },
  {
    name: "loaded",
    caption:
      "On load, the Shopper entity in this tab asked the server's Stock entity: 3 teas and 3 mugs left.",
    act: noAct,
    focus: (page) => ({ area: app(page), rings: lines(page) }),
  },
  {
    name: "press",
    caption: "Now press Reserve one tea.",
    act: async (page) => ({ rowsBefore: await rows(page).count() }),
    focus: (page) => ({ area: app(page), rings: [button(page, "Reserve one tea")] }),
  },
  {
    name: "log",
    caption:
      "The devtools log, in order: asked (the press), the message to the server, the server's answer, reserved.",
    act: async (page, found) => {
      await reserve(page, "tea")
      await shows(page.getByLabel("Tea left"), /^2$/)
      await rows(page)
        .nth(found.rowsBefore + 3)
        .waitFor()
    },
    focus: (page, found) => {
      const added = newRows(page, found.rowsBefore, found.rowsBefore + 4)
      return { area: rows(page).nth(found.rowsBefore), rings: [{ at: added, label: "One press" }] }
    },
  },
  {
    name: "trace",
    caption:
      "The trace of that press. The highlighted rows ran on the server: its Stock entity, in the same trace.",
    act: async (page, found) => {
      await rows(page)
        .nth(found.rowsBefore + 3)
        .click()
      await button(page, "Refresh trace").click()
      await page.locator("[data-where=backend]").first().waitFor({ timeout: 10000 })
    },
    focus: (page) => ({
      area: page.locator("[data-area=trace] [data-bar]"),
      rings: [{ at: page.locator("[data-where=backend]"), label: "On the server" }],
    }),
  },
  {
    name: "basket",
    caption: "The basket now holds 1 tea, and the server says 2 are left.",
    act: async (page) => {
      await button(page, "Back to now").click()
    },
    focus: (page) => ({
      area: app(page),
      rings: [line(page, "Tea")],
    }),
  },
  {
    name: "more",
    caption: "Two more teas and one mug: 3 teas in the basket, none left on the server.",
    act: async (page) => {
      await reserve(page, "tea")
      await shows(page.getByLabel("Tea left"), /^1$/)
      await reserve(page, "tea")
      await shows(page.getByLabel("Tea left"), /^0$/)
      await reserve(page, "mug")
      await shows(page.getByLabel("Mug in basket"), /^1$/)
    },
    focus: (page) => ({ area: app(page), rings: lines(page) }),
  },
  {
    name: "sold-out",
    caption: "A fourth tea: the server's Stock entity refuses it. Sold out.",
    act: async (page) => {
      const rowsBefore = await rows(page).count()
      await reserve(page, "tea")
      await shows(app(page).locator("p[role=status]"), "No tea left")
      await rows(page)
        .nth(rowsBefore + 3)
        .waitFor()
      return { rowsBefore }
    },
    focus: (page) => ({ area: app(page), rings: [app(page).locator("p[role=status]")] }),
  },
  {
    name: "sold-out-log",
    caption:
      "In the log: asked, the message, the server's answer, then soldOut instead of reserved.",
    act: async (page, found) => {
      await rows(page)
        .nth(found.rowsBefore + 3)
        .scrollIntoViewIfNeeded()
    },
    focus: (page, found) => ({
      area: rows(page).nth(found.rowsBefore),
      rings: [
        {
          at: newRows(page, found.rowsBefore, found.rowsBefore + 4),
          label: "Refused by the server",
        },
      ],
    }),
  },
  {
    name: "export",
    caption: "The Stores panel exports the basket's whole log as text, to replay later.",
    act: async (page) => {
      await openStores(page)
      await store(page).getByRole("button", { name: "Export log" }).click()
      await page.waitForTimeout(300)
      const log = await store(page).getByLabel(`${storeName} exported log`).inputValue()
      await store(page).getByRole("button", { name: "Record as a test" }).click()
      const recording = await store(page).getByLabel(`${storeName} recording`).inputValue()
      await Bun.write(`${root}test/session.recording.json`, recording)
      await store(page).getByRole("button", { name: "Export log" }).scrollIntoViewIfNeeded()
      return { log, recordedState: (await stateOf(page)) ?? "" }
    },
    focus: (page) => ({
      area: store(page).getByRole("button", { name: "Export log" }),
      rings: [
        store(page).getByRole("button", { name: "Export log" }),
        store(page).getByLabel(`${storeName} exported log`),
      ],
    }),
  },
  {
    name: "reloaded",
    caption: "Reload the tab: the basket comes back from IndexedDB, 3 teas and 1 mug.",
    act: async (page) => {
      await page.reload()
      await shows(page.getByLabel("Tea in basket"), /^3$/)
      await loaded(page, "0", "2")
    },
    focus: (page) => ({
      area: app(page),
      rings: lines(page),
    }),
  },
  {
    name: "wiped",
    caption: "Delete IndexedDB and reload: the basket is empty. The server still has no tea.",
    act: async (page) => {
      await page.evaluate(() => {
        indexedDB.deleteDatabase("entity-devtools")
      })
      await page.reload()
      await shows(page.getByLabel("Tea in basket"), /^0$/)
      await loaded(page, "0", "2")
    },
    focus: (page) => ({
      area: app(page),
      rings: lines(page),
    }),
  },
  {
    name: "paste",
    caption: "Paste the exported log into the Stores panel, then press Load log.",
    act: async (page, found) => {
      await devtools(page)
      await openStores(page)
      await store(page).getByLabel(`${storeName} log to load`).fill(found.log)
      await store(page).getByRole("button", { name: "Load log" }).scrollIntoViewIfNeeded()
    },
    focus: (page) => ({
      area: store(page).getByLabel(`${storeName} log to load`),
      rings: [
        store(page).getByLabel(`${storeName} log to load`),
        store(page).getByRole("button", { name: "Load log" }),
      ],
    }),
  },
  {
    name: "replayed",
    caption: "The basket is rebuilt from the log alone: 3 teas and 1 mug again, the same state.",
    act: async (page) => {
      await store(page).getByRole("button", { name: "Load log" }).click()
      await shows(page.getByLabel("Tea in basket"), /^3$/)
      return { replayedState: (await stateOf(page)) ?? "" }
    },
    focus: (page) => ({
      area: app(page),
      rings: lines(page),
    }),
  },
  {
    name: "step-back",
    caption: "Step the replay back to the first reservation in the log.",
    act: async (page) => {
      const first = store(page).getByRole("listitem").filter({ hasText: '"left":2}' }).first()
      await first.scrollIntoViewIfNeeded()
      await first.getByRole("button").click()
      await shows(page.getByLabel("Tea in basket"), /^1$/)
    },
    focus: (page) => {
      const first = store(page).getByRole("listitem").filter({ hasText: '"left":2}' }).first()
      return { area: first, rings: [first] }
    },
  },
  {
    name: "stepped",
    caption: "The page shows that moment again: 1 tea in the basket, 2 left on the server.",
    act: noAct,
    focus: (page) => ({
      area: app(page),
      rings: [line(page, "Tea")],
    }),
  },
]

const boxOf = async (locator: Locator): Promise<Box> => {
  const box = await locator.boundingBox()
  if (box === null) throw new Error(`Nothing on screen for ${String(locator)}`)
  return box
}

const ringOf = async (ring: Locator | LabelledRing): Promise<ReadonlyArray<Ring>> => {
  if ("at" in ring) {
    const boxes = await Promise.all((await each(ring.at)).map(boxOf))
    return [{ box: around(boxes), label: ring.label }]
  }
  return [{ box: await boxOf(ring) }]
}

const around = (boxes: ReadonlyArray<Box>): Box => {
  const left = Math.min(...boxes.map((box) => box.x))
  const top = Math.min(...boxes.map((box) => box.y))
  const right = Math.max(...boxes.map((box) => box.x + box.width))
  const bottom = Math.max(...boxes.map((box) => box.y + box.height))
  return { x: left, y: top, width: right - left, height: bottom - top }
}

const shoot = async (page: Page, filmed: Filmed, step: Step): Promise<Filmed> => {
  const acted = await step.act(page, filmed.found).catch(async (error: unknown) => {
    await page.screenshot({ path: `${film}failed-${step.name}.png` })
    throw new Error(`Step ${step.name} failed: ${String(error)}`)
  })
  const found = { ...filmed.found, ...acted }
  await page.waitForTimeout(500)
  const focus = step.focus(page, found)
  const rings = (await Promise.all(focus.rings.map(ringOf))).flat()
  const area = around(await Promise.all((await focus.area.all()).map(boxOf)))
  const file = `${String(filmed.shots.length + 1).padStart(2, "0")}-${step.name}.png`
  await page.screenshot({ path: `${film}${file}` })
  const devtoolsOpen = await page.locator("[data-spar-devtools-sheet]").isVisible()
  const shot = {
    file,
    caption: step.caption,
    crop: around([area, ...rings.map((ring) => ring.box)]),
    rings,
    devtoolsOpen,
  }
  return { shots: [...filmed.shots, shot], found }
}

const nothingFound: Found = { log: "", recordedState: "", replayedState: "", rowsBefore: 0 }

const run = async () => {
  await waitFor(`${backend}/spans/none`)
  await waitFor(site)
  const browser = await launch()
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 })
  const page = await context.newPage()
  page.on("pageerror", (error) => console.error(`pageerror: ${error.message}`))
  const filmed = await steps.reduce<Promise<Filmed>>(
    async (done, step) => shoot(page, await done, step),
    Promise.resolve({ shots: [], found: nothingFound }),
  )
  await context.close()
  await browser.close()
  return filmed
}

const { shots, found } = await run().finally(stopServers)
const same = found.recordedState !== "" && found.recordedState === found.replayedState
await Bun.write(`${film}shots.json`, JSON.stringify({ viewport, shots, same }, null, 2))
console.log(JSON.stringify({ shots: shots.length, sameStateAfterReplay: same }))
process.exit(same ? 0 : 1)
