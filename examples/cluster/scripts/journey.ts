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
const page = await browser.newPage()
await page.goto(`http://127.0.0.1:${port}/`)

const counterA = panel(page, "Counter a")
await shows(counterA.getByLabel("Count a"), /^0$/)
await counterA.getByRole("button", { name: "Add one to a" }).click()
await counterA.getByRole("button", { name: "Add one to a" }).click()
await shows(counterA.getByLabel("Count a"), /^2$/)
await shows(panel(page, "Counter b").getByLabel("Count b"), /^0$/)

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

first.kill()
await first.exited
await shows(panel(page, "All todos").getByRole("status"), "Server unreachable")
const offlineAdd = performance.now()
await form.getByLabel("Todo title").fill("Written offline")
await form.getByRole("button", { name: "Add todo" }).click()
const offlineAnswer = await Promise.race([
  form
    .getByRole("alert")
    .filter({ hasText: /./ })
    .waitFor({ timeout: 4000 })
    .then(async () => (await form.getByRole("alert").textContent()) ?? ""),
  Bun.sleep(4000).then(() => "no answer within 4 seconds"),
])
const offlineWait = performance.now() - offlineAdd

const second = serve()
await waitForServer()
await shows(panel(page, "All todos").getByRole("listitem"), "Buy milk")
const sentAfterReconnect = await panel(page, "All todos")
  .getByRole("listitem")
  .filter({ hasText: "Written offline" })
  .waitFor({ timeout: 4000 })
  .then(
    () => true,
    () => false,
  )

await browser.close()
second.kill()

console.log(
  JSON.stringify(
    {
      engine: engine(),
      passed: true,
      roundTripMs: Math.round(roundTrip),
      offlineAnswer,
      offlineWaitMs: Math.round(offlineWait),
      sentAfterReconnect,
    },
    null,
    2,
  ),
)
