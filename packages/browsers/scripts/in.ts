import { mkdir, mkdtemp, rm } from "node:fs/promises"
import { basename, join } from "node:path"
import { engine, freePort } from "./launch.ts"

const image = "mcr.microsoft.com/playwright:v1.65.1-noble"

const port = await freePort()

const endpoint = `ws://127.0.0.1:${port}/`

const command = Bun.argv.slice(2)

type Runtime = ReadonlyArray<string>

const found = (name: string, extra: ReadonlyArray<string>): ReadonlyArray<Runtime> => {
  const program = Bun.which(name)

  return program === null ? [] : [[program, ...extra]]
}

const runtimes: ReadonlyArray<Runtime> = [
  ...found("podman", []),
  ...found("podman", ["--storage-opt", "ignore_chown_errors=true"]),
  ...found("docker", []),
]

const wantsContainer = engine() === "webkit" && process.platform === "linux"

const listening = async (left: number): Promise<boolean> => {
  const answered = await fetch(`http://127.0.0.1:${port}/`, {
    signal: AbortSignal.timeout(2000),
  }).then(
    () => true,
    () => false,
  )
  if (answered) return true
  if (left === 0) return false

  await Bun.sleep(500)

  return listening(left - 1)
}

type Extra = Readonly<Record<string, string>>

const script = command.find((part) => part.startsWith("scripts/"))

const limit = Number(Bun.env["SPAR_BROWSER_LIMIT_SECONDS"] ?? "480")

const plainly = (extra: Extra): Promise<number> =>
  Bun.spawn(command, {
    stdio: ["inherit", "inherit", "inherit"],
    env: { ...Bun.env, ...extra },
  }).exited

const folderFor = async (check: string): Promise<string> => {
  const failed = join(process.cwd(), "artifacts", "failed")

  await mkdir(failed, { recursive: true })

  return mkdtemp(join(failed, `${basename(check, ".ts")}-${engine()}-`))
}

const stoppedAt = async (
  child: Bun.Subprocess,
  seconds: number,
  said: (line: string) => unknown,
): Promise<void> => {
  await Bun.sleep(seconds * 1000)
  said(`Still running after ${seconds} seconds, so it was stopped`)
  child.kill("SIGTERM")
  await Bun.sleep(30_000)
  child.kill("SIGKILL")
}

const withEvidence = async (check: string, extra: Extra): Promise<number> => {
  const folder = await folderFor(check)
  const output = Bun.file(join(folder, "output.log")).writer()
  const child = Bun.spawn(command, {
    stdio: ["inherit", "pipe", "pipe"],
    env: { ...Bun.env, ...extra, SPAR_BROWSER_EVIDENCE: folder },
  })
  const shown = (to: NodeJS.WriteStream) =>
    new WritableStream<Uint8Array>({
      write: async (chunk) => {
        to.write(chunk)
        await output.write(chunk)
        await output.flush()
      },
    })
  const streamed = Promise.all([
    child.stdout.pipeTo(shown(process.stdout)),
    child.stderr.pipeTo(shown(process.stderr)),
  ])

  void stoppedAt(child, limit, (line) => {
    console.error(line)
    void output.write(`${line}\n`)
  })

  const code = await child.exited

  await Promise.race([streamed, Bun.sleep(2000)])
  await output.end()

  if (code === 0) await rm(folder, { recursive: true, force: true })
  else console.error(`Output, traces and screenshots are in ${folder}`)

  return code
}

const onHost = (extra: Extra): Promise<number> =>
  script === undefined ? plainly(extra) : withEvidence(script, extra)

const withServerFrom = async (
  program: Runtime,
  others: ReadonlyArray<Runtime>,
): Promise<number> => {
  const container = `spar-${engine()}-${process.pid}-${others.length}`
  const server = Bun.spawn(
    [
      ...program,
      "run",
      "--rm",
      "--name",
      container,
      "--network=host",
      "--ipc=host",
      image,
      "npx",
      "-y",
      "playwright@1.65.1",
      "run-server",
      "--port",
      String(port),
      "--host",
      "127.0.0.1",
    ],
    { stdout: "ignore", stderr: "inherit" },
  )
  const stop = async (): Promise<void> => {
    await Bun.spawn([...program, "stop", "--time", "2", container], {
      stdout: "ignore",
      stderr: "ignore",
    }).exited
    await server.exited
  }
  const up = await Promise.race([listening(480), server.exited.then(() => false)])
  if (up) return onHost({ SPAR_BROWSER_SERVER: endpoint }).finally(stop)

  await stop()
  console.error(`${program.join(" ")} could not start the ${engine()} server from ${image}`)

  return inContainer(others)
}

const inContainer = (programs: ReadonlyArray<Runtime>): Promise<number> => {
  const [first, ...others] = programs
  if (first === undefined) return onHost({})

  return withServerFrom(first, others)
}

const run = (): Promise<number> => {
  if (!wantsContainer) return onHost({})
  if (Bun.env["SPAR_BROWSER_SERVER"] !== undefined) return onHost({})

  return inContainer(runtimes)
}

process.exit(await run())
