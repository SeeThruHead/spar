import { mkdir, mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Schema } from "effect"

const root = join(import.meta.dir, "..")

const publicHosts = ["https://github.com/", "https://registry.npmjs.org/", "https://pkg.pr.new/"]

const consumed = ["spar", "ui", "pleat", "ui-pleat"]

const tooling = ["lint"]

const Manifest = Schema.Struct({
  name: Schema.String,
  dependencies: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
})

type Manifest = typeof Manifest.Type

const fail = (said: string): never => {
  console.error(said)
  process.exit(1)
}

const isPublic = (url: string): boolean => publicHosts.some((host) => url.startsWith(host))

const privateIn = (text: string, found: RegExp): ReadonlyArray<string> =>
  [...text.matchAll(found)].map(([, url = ""]) => url).filter((url) => !isPublic(url))

const run = async (
  said: string,
  command: ReadonlyArray<string>,
  cwd: string,
  env: Readonly<Record<string, string>>,
): Promise<void> => {
  const child = Bun.spawn([...command], { cwd, env, stdout: "pipe", stderr: "pipe" })
  const [out, error, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])

  if (code !== 0) fail(`${said} failed, exit ${code}:\n${out}${error}`)

  console.log(said)
}

const manifestOf = async (directory: string): Promise<Manifest> =>
  Schema.decodeUnknownSync(Manifest)(await Bun.file(join(directory, "package.json")).json())

const places = async (clone: string): Promise<ReadonlyMap<string, string>> => {
  const paths = [...consumed, ...tooling].map((name) => `packages/${name}`)
  const all = [...paths, "vendor/pleat/packages/core"]
  const manifests = await Promise.all(all.map((path) => manifestOf(join(clone, path))))

  return new Map(manifests.map(({ name }, index) => [name, all[index] ?? ""]))
}

const needsOf = async (
  clone: string,
  known: ReadonlyMap<string, string>,
  path: string,
): Promise<ReadonlyArray<string>> => {
  const { dependencies = {} } = await manifestOf(join(clone, path))
  const next = Object.keys(dependencies).flatMap((name) => known.get(name) ?? [])
  const deeper = await Promise.all(next.map((each) => needsOf(clone, known, each)))

  return [...new Set([path, ...deeper.flat()])]
}

const consume = async (
  home: string,
  clone: string,
  env: Readonly<Record<string, string>>,
  known: ReadonlyMap<string, string>,
  name: string,
): Promise<void> => {
  const needs = await needsOf(clone, known, `packages/${name}`)
  const workspaces = [...needs, ...tooling.map((each) => `packages/${each}`)].map(
    (path) => `vendor/spar/${path}`,
  )

  await Bun.write(
    join(home, "package.json"),
    JSON.stringify({ name: "consumer", private: true, workspaces }),
  )
  await rm(join(home, "bun.lock"), { force: true })
  await run(
    `A project with ${name} and only what it depends on installs`,
    ["bun", "install", "--ignore-scripts"],
    home,
    env,
  )
}

const closed = privateIn(
  `${await Bun.file(join(root, ".gitmodules")).text()}`,
  /^\s*url = (.+)$/gm,
).concat(privateIn(await Bun.file(join(root, "bun.lock")).text(), /"(https?:\/\/[^"]+)"/g))

if (closed.length > 0) fail(`Not reachable from outside: ${closed.join(", ")}`)

const home = await mkdtemp(join(tmpdir(), "spar-fresh-"))
const clone = join(home, "vendor", "spar")
const env = {
  PATH: process.env["PATH"] ?? "",
  HOME: join(home, "home"),
  GIT_TERMINAL_PROMPT: "0",
  BUN_INSTALL_CACHE_DIR: join(home, "cache"),
}

await mkdir(env.HOME, { recursive: true })
await run("Cloned", ["git", "clone", "-q", "--no-local", root, clone], home, env)
await run("Submodules fetched", ["git", "submodule", "update", "-q", "--init"], clone, env)
await run(
  "A fresh clone installs",
  ["bun", "install", "--frozen-lockfile", "--ignore-scripts"],
  clone,
  env,
)

const known = await places(clone)

await consumed.reduce<Promise<void>>(
  (before, name) => before.then(() => consume(home, clone, env, known, name)),
  Promise.resolve(),
)
await rm(home, { recursive: true, force: true })
