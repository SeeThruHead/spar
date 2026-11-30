import { chromium, firefox, webkit } from "playwright"
import type { Browser } from "playwright"
import { watched } from "./evidence.ts"

const engines = { chromium, firefox, webkit }

export type Engine = keyof typeof engines

const isEngine = (name: string): name is Engine => Object.hasOwn(engines, name)

export const engine = (): Engine => {
  const asked = Bun.env["SPAR_BROWSER"] ?? "chromium"
  if (!isEngine(asked))
    throw new Error(`SPAR_BROWSER is "${asked}"; use chromium, firefox or webkit`)

  return asked
}

const started = (): Promise<Browser> => {
  const server = Bun.env["SPAR_BROWSER_SERVER"]
  if (server === undefined) return engines[engine()].launch({ handleSIGTERM: false })

  return engines[engine()].connect(server)
}

export const launch = async (): Promise<Browser> => {
  const browser = await started()
  const folder = Bun.env["SPAR_BROWSER_EVIDENCE"]

  return folder === undefined ? browser : watched(browser, folder)
}

export const freePort = async (): Promise<number> => {
  const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("") })
  const port = probe.port ?? 0

  await probe.stop(true)

  return port
}
