import { freePort, launch } from "@spar/browsers"
import type { Locator, Page } from "playwright"

type Shot = { readonly file: string; readonly caption: string }

type Found = {
  readonly log: string
  readonly recordedState: string
  readonly replayedState: string
}

type Filmed = { readonly shots: ReadonlyArray<Shot>; readonly found: Found }

type Step = {
  readonly name: string
  readonly caption: string
  readonly act: (page: Page, found: Found) => Promise<Partial<Found> | void>
}

const root = new URL("..", import.meta.url).pathname
const film = `${root}artifacts/film/`
const backendPort = await freePort()
const pagePort = await freePort()
const backend = `http://127.0.0.1:${backendPort}`
const site = `http://127.0.0.1:${pagePort}/`
const storeName = "entity-devtools/Basket"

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

const reserve = (page: Page, sku: string) =>
  page.getByRole("button", { name: `Reserve one ${sku}` }).click()

const devtools = (page: Page) => page.keyboard.press("Alt+Shift+D")

const store = (page: Page) => page.getByRole("region", { name: storeName })

const stateOf = (page: Page) => store(page).getByLabel(`${storeName} state`).textContent()

const openStores = (page: Page) =>
  page.getByRole("button", { name: "Stores", exact: true }).last().click()

const steps: ReadonlyArray<Step> = [
  {
    name: "start",
    caption: "The page: a Basket store that is the state of a browser entity",
    act: async (page) => {
      await page.goto(site)
      await shows(page.getByLabel("Tea in basket"), "?")
    },
  },
  {
    name: "devtools",
    caption: "Spar's devtools, opened with Alt+Shift+D; nothing has happened yet",
    act: devtools,
  },
  {
    name: "one-action",
    caption: "One press: the asked command, the frame to the server, its answer, reserved",
    act: async (page) => {
      await reserve(page, "tea")
      await shows(page.getByLabel("Tea left"), /^2$/)
    },
  },
  {
    name: "trace",
    caption: "That press's trace: page spans, the server's Stock entity spans, back in the page",
    act: async (page) => {
      await page.getByText(/^4$/).first().click()
      await page.getByRole("button", { name: "Refresh trace" }).click()
      await page.locator("[data-where=backend]").first().waitFor({ timeout: 10000 })
    },
  },
  {
    name: "sold-out",
    caption: "Three teas, then the server refuses a fourth (SoldOut), then a mug",
    act: async (page) => {
      await page.getByRole("button", { name: "Back to now" }).click()
      await reserve(page, "tea")
      await shows(page.getByLabel("Tea left"), /^1$/)
      await reserve(page, "tea")
      await shows(page.getByLabel("Tea left"), /^0$/)
      await reserve(page, "tea")
      await shows(page.getByRole("status"), "No tea left")
      await reserve(page, "mug")
      await shows(page.getByLabel("Mug in basket"), /^1$/)
    },
  },
  {
    name: "exported",
    caption: "The Basket store's log exported, and the session saved as a test recording",
    act: async (page) => {
      await openStores(page)
      await store(page).getByRole("button", { name: "Export log" }).click()
      await page.waitForTimeout(300)
      const log = await store(page).getByLabel(`${storeName} exported log`).inputValue()
      await store(page).getByRole("button", { name: "Record as a test" }).click()
      const recording = await store(page).getByLabel(`${storeName} recording`).inputValue()
      await Bun.write(`${root}test/session.recording.json`, recording)
      return { log, recordedState: (await stateOf(page)) ?? "" }
    },
  },
  {
    name: "reloaded",
    caption: "Reload: the basket comes back from IndexedDB",
    act: async (page) => {
      await page.reload()
      await shows(page.getByLabel("Tea in basket"), /^3$/)
      await shows(page.getByLabel("Mug in basket"), /^1$/)
    },
  },
  {
    name: "wiped",
    caption: "IndexedDB deleted and the tab reloaded: an empty basket",
    act: async (page) => {
      await page.evaluate(() => {
        indexedDB.deleteDatabase("entity-devtools")
      })
      await page.reload()
      await shows(page.getByLabel("Tea in basket"), "?")
      await devtools(page)
      await openStores(page)
    },
  },
  {
    name: "replayed",
    caption: "The recorded log loaded: it replays to the same states, without the server",
    act: async (page, found) => {
      await store(page).getByLabel(`${storeName} log to load`).fill(found.log)
      await store(page).getByRole("button", { name: "Load log" }).click()
      await shows(page.getByLabel("Tea in basket"), /^3$/)
      return { replayedState: (await stateOf(page)) ?? "" }
    },
  },
  {
    name: "step-1",
    caption: "Stepping through the replay: after action 1, tea asked for",
    act: async (page) => {
      await store(page).getByRole("button", { name: "Go to 1", exact: true }).click()
      await shows(page.getByRole("status"), "Asking the server for tea")
    },
  },
  {
    name: "step-2",
    caption: "After action 2: reserved, the server's answer of 2 left",
    act: async (page) => {
      await store(page).getByRole("button", { name: "Go to 2", exact: true }).click()
      await shows(page.getByLabel("Tea left"), /^2$/)
    },
  },
]

const shoot = async (page: Page, filmed: Filmed, step: Step): Promise<Filmed> => {
  const found = await step.act(page, filmed.found).catch(async (error: unknown) => {
    await page.screenshot({ path: `${film}failed-${step.name}.png` })
    throw new Error(`Step ${step.name} failed: ${String(error)}`)
  })
  await page.waitForTimeout(500)
  const file = `${String(filmed.shots.length + 1).padStart(2, "0")}-${step.name}.png`
  await page.screenshot({ path: `${film}${file}` })
  return {
    shots: [...filmed.shots, { file, caption: step.caption }],
    found: { ...filmed.found, ...found },
  }
}

const nothingFound: Found = { log: "", recordedState: "", replayedState: "" }

const run = async () => {
  await waitFor(`${backend}/spans/none`)
  await waitFor(site)
  const browser = await launch()
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
    recordVideo: { dir: film, size: { width: 1400, height: 900 } },
  })
  const page = await context.newPage()
  page.on("pageerror", (error) => console.error(`pageerror: ${error.message}`))
  const filmed = await steps.reduce<Promise<Filmed>>(
    async (done, step) => shoot(page, await done, step),
    Promise.resolve({ shots: [], found: nothingFound }),
  )
  const video = await page.video()?.path()
  await context.close()
  await browser.close()
  return { ...filmed, video }
}

const { shots, found, video } = await run().finally(stopServers)
const same = found.recordedState !== "" && found.recordedState === found.replayedState
await Bun.write(`${film}shots.json`, JSON.stringify({ shots, video, same }, null, 2))
console.log(JSON.stringify({ shots: shots.length, sameStateAfterReplay: same }))
process.exit(same ? 0 : 1)
