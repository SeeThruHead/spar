import { engine, freePort, launch } from "@spar/browsers"

const root = new URL("..", import.meta.url).pathname

const port = await freePort()

const server = Bun.spawn(["bun", `${root}scripts/server.ts`], {
  env: { ...Bun.env, PORT: String(port), DATA: `${root}.data/bench-${port}/` },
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

await waitForServer()
const browser = await launch()
const page = await browser.newPage()
await page.goto(`http://127.0.0.1:${port}/bench.html`)
await page.locator("#out").filter({ hasText: "timings" }).waitFor({ timeout: 60000 })
const result = (await page.locator("#out").textContent()) ?? ""
await browser.close()
server.kill()
console.log(JSON.stringify({ engine: engine(), ...JSON.parse(result) }, null, 2))
