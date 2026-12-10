import { engine, freePort, launch } from "@spar/browsers"
import type { Locator, Page } from "playwright"

const root = new URL("..", import.meta.url).pathname

const port = await freePort()

const data = `${root}.data/journey-${port}/`

const serve = () =>
  Bun.spawn(["bun", `${root}scripts/server.ts`], {
    env: { ...Bun.env, PORT: String(port), DATA: data },
    stdout: "ignore",
    stderr: "inherit",
  })

const waitForServer = async (): Promise<void> => {
  const answered = await fetch(`http://127.0.0.1:${port}/`).then(
    (response) => response.ok,
    () => false,
  )
  if (answered) return
  await Bun.sleep(100)
  return waitForServer()
}

const shows = (locator: Locator, text: string | RegExp): Promise<void> =>
  locator.filter({ hasText: text }).first().waitFor({ timeout: 5000 })

const panel = (page: Page, name: string) => page.getByRole("article", { name, exact: true })

const first = serve()
await waitForServer()

const browser = await launch()
const context = await browser.newContext()
const page = await context.newPage()
await page.goto(`http://127.0.0.1:${port}/`)

const counterA = panel(page, "Counter a")
await shows(counterA.getByLabel("Count a"), /^0$/)
await counterA.getByRole("button", { name: "Add one to a" }).click()
await counterA.getByRole("button", { name: "Add one to a" }).click()
await shows(counterA.getByLabel("Count a"), /^2$/)
await shows(panel(page, "Counter b").getByLabel("Count b"), /^0$/)

const alchemy = page.getByRole("article", { name: "Alchemy counter a" })
const addAlchemy = alchemy.getByRole("button", { name: "Add one to a" })
await Array.from({ length: 6 }).reduce<Promise<void>>(
  (clicked) => clicked.then(() => addAlchemy.click()),
  Promise.resolve(),
)
await shows(alchemy.getByLabel("Alchemy count a"), /^5$/)
await shows(alchemy.getByRole("alert"), "It stops at 5")

const cart = page.getByRole("region", { name: "Cart" })
await cart.getByRole("button", { name: "Add tea" }).click()
await cart.getByRole("button", { name: "Add tea" }).click()
await cart.getByRole("button", { name: "Add cake" }).click()
await shows(cart.getByLabel("Items"), /^3$/)
await shows(cart.getByLabel("Total"), /^14$/)
await cart.getByRole("button", { name: "Add jam" }).click()
await cart.getByRole("button", { name: "Add jam" }).click()
await cart.getByRole("button", { name: "Add jam" }).click()
await shows(cart.getByRole("alert"), "The cart holds 5 items")

const form = page.getByRole("region", { name: "New todo" })
await form.getByRole("button", { name: "Add todo" }).click()
await shows(form.getByRole("alert"), "A todo needs a title")
await form.getByLabel("Todo title").fill("Buy milk")
const clicked = performance.now()
await form.getByRole("button", { name: "Add todo" }).click()
await shows(panel(page, "All todos").getByRole("listitem"), "Buy milk")
const roundTrip = performance.now() - clicked
await shows(panel(page, "All todos again").getByRole("listitem"), "Buy milk")
await shows(panel(page, "Open todos").getByRole("listitem"), "Buy milk")
await shows(panel(page, "All todos").getByLabel("All todos streams"), /^1$/)
await shows(panel(page, "All todos again").getByLabel("All todos again streams"), /^1$/)

await panel(page, "All todos").getByLabel("Buy milk").check()
await panel(page, "Open todos").getByRole("listitem").waitFor({ state: "detached", timeout: 5000 })

await page.reload()
await shows(panel(page, "All todos").getByRole("listitem"), "Buy milk")
await panel(page, "All todos").getByLabel("Buy milk").isChecked()
await shows(cart.getByLabel("Items"), /^5$/)
await shows(panel(page, "Counter a").getByLabel("Count a"), /^0$/)

const offlineItems = (on: Page) =>
  panel(on, "All todos").getByRole("listitem").filter({ hasText: "Written offline" })

const offline = await context.newPage()
await offline.routeWebSocket(/\/rpc$/, (socket) => socket.close())
await page.close()
await offline.goto(`http://127.0.0.1:${port}/`)
await shows(panel(offline, "All todos").getByRole("status"), "Server unreachable")
const offlineForm = offline.getByRole("region", { name: "New todo" })
await offlineForm.getByLabel("Todo title").fill("Written offline")
await offlineForm.getByRole("button", { name: "Add todo" }).click()
await shows(offlineForm.getByRole("alert"), "Saved on this device")
const offlineAnswer = (await offlineForm.getByRole("alert").textContent()) ?? ""
await offline.reload()
await shows(panel(offline, "All todos").getByRole("status"), "Server unreachable")
const outboxAfterReload = await offline.evaluate(() => localStorage.getItem("spar-cluster/outbox"))
const savedAcrossReload = outboxAfterReload?.includes("Written offline") === true
await offline.close()

const online = await context.newPage()
await online.goto(`http://127.0.0.1:${port}/`)
const reconnected = performance.now()
await shows(offlineItems(online), "Written offline")
const deliveredMs = performance.now() - reconnected
await Bun.sleep(2500)
const deliveredOnline = await offlineItems(online).count()

first.kill()
await first.exited
const second = serve()
await waitForServer()
await online.reload()
await shows(offlineItems(online), "Written offline")
await Bun.sleep(2500)
const afterServerRestart = await offlineItems(online).count()

await browser.close()
second.kill()

const passed = savedAcrossReload && deliveredOnline === 1 && afterServerRestart === 1

console.log(
  JSON.stringify(
    {
      engine: engine(),
      passed,
      roundTripMs: Math.round(roundTrip),
      offlineAnswer,
      savedAcrossReload,
      deliveredAfterReconnectMs: Math.round(deliveredMs),
      copiesAfterReconnect: deliveredOnline,
      copiesAfterServerRestart: afterServerRestart,
    },
    null,
    2,
  ),
)

if (!passed) process.exit(1)
