import { freePort, launch } from "@spar/browsers"
import type { Locator, Page } from "playwright"

const root = new URL("..", import.meta.url).pathname

const port = await freePort()

const server = Bun.spawn(["bun", `${root}scripts/server.ts`], {
  env: { ...Bun.env, PORT: String(port) },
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

await waitForServer()
const browser = await launch()
const page = await browser.newPage()
await page.goto(`http://127.0.0.1:${port}/`)

await panel(page, "Counter a").getByRole("button", { name: "Add one to a" }).click()
await shows(panel(page, "Counter a").getByLabel("Count a"), /^1$/)
const cart = page.getByRole("region", { name: "Cart" })
await cart.getByRole("button", { name: "Add tea" }).click()
await shows(cart.getByLabel("Items"), /^1$/)
const form = page.getByRole("region", { name: "New todo" })
await form.getByLabel("Todo title").fill("Buy milk")
const clicked = performance.now()
await form.getByRole("button", { name: "Add todo" }).click()
await shows(panel(page, "All todos").getByRole("listitem"), "Buy milk")
const roundTrip = performance.now() - clicked
await shows(panel(page, "All todos again").getByRole("listitem"), "Buy milk")
await page.reload()
await shows(panel(page, "All todos").getByRole("listitem"), "Buy milk")
await shows(cart.getByLabel("Items"), /^1$/)

await browser.close()
server.kill()
console.log(JSON.stringify({ passed: true, roundTripMs: Math.round(roundTrip) }))
