import { mkdtemp } from "node:fs/promises"
import { join } from "node:path"
import type { Browser, BrowserContext, Page } from "playwright"

const kept = new Map<BrowserContext, string>()

const quietly = (work: Promise<unknown>): Promise<unknown> => work.catch(() => undefined)

const shot = (page: Page, path: string): Promise<unknown> =>
  quietly(page.screenshot({ path, timeout: 5000 }))

const saved = async (context: BrowserContext): Promise<void> => {
  const path = kept.get(context)
  if (path === undefined) return

  kept.delete(context)
  await Promise.all(
    context.pages().map((page, index) => shot(page, join(path, `page-${index}.png`))),
  )
  await quietly(context.tracing.stop({ path: join(path, "trace.zip") }))
}

const savedAll = (): Promise<unknown> => Promise.all([...kept.keys()].map(saved))

const shotBefore = (page: Page, path: string): Page =>
  new Proxy(page, {
    get: (target, name) => {
      if (name === "close")
        return () => shot(target, join(path, "closed-page.png")).then(() => target.close())

      return boundTo(target, name)
    },
  })

const recorded = async (context: BrowserContext, folder: string): Promise<BrowserContext> => {
  await context.tracing.start({ screenshots: true, snapshots: true })
  const path = await mkdtemp(join(folder, "context-"))

  kept.set(context, path)

  return new Proxy(context, {
    get: (target, name) => {
      if (name === "close") return () => saved(target).then(() => target.close())
      if (name === "newPage") return () => target.newPage().then((page) => shotBefore(page, path))

      return boundTo(target, name)
    },
  })
}

const boundTo = (target: object, name: string | symbol): unknown => {
  const value: unknown = Reflect.get(target, name, target)

  return typeof value === "function" ? value.bind(target) : value
}

const closingBoth = (page: Page, context: BrowserContext): Page =>
  new Proxy(page, {
    get: (target, name) => {
      if (name === "close") return () => target.close().then(() => context.close())

      return boundTo(target, name)
    },
  })

const leaveWith = (code: number) => (cause: unknown) => {
  if (code === 1) console.error(cause)

  void savedAll().finally(() => process.exit(code))
}

const onTheWayOut = (): void => {
  process.once("uncaughtException", leaveWith(1))
  process.once("unhandledRejection", leaveWith(1))
  process.once("SIGTERM", leaveWith(143))
}

export const watched = (browser: Browser, folder: string): Browser => {
  onTheWayOut()

  return new Proxy(browser, {
    get: (target, name) => {
      if (name === "close") return () => savedAll().then(() => target.close())
      if (name === "newContext")
        return (options?: Parameters<Browser["newContext"]>[0]) =>
          target.newContext(options).then((context) => recorded(context, folder))
      if (name === "newPage")
        return (options?: Parameters<Browser["newPage"]>[0]) =>
          target
            .newContext(options)
            .then((context) => recorded(context, folder))
            .then((context) => context.newPage().then((page) => closingBoth(page, context)))

      return boundTo(target, name)
    },
  })
}
