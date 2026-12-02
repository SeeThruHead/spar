const semaphore = "/usr/local/bin/heavy"

const workersEach = "4"

const command = Bun.argv.slice(2)

const hasSemaphore = await Bun.file(semaphore).exists()

const run = Bun.spawnSync(hasSemaphore ? [semaphore, ...command] : command, {
  stdio: ["inherit", "inherit", "inherit"],
  env: { ...Bun.env, VITEST_MAX_WORKERS: Bun.env["VITEST_MAX_WORKERS"] ?? workersEach },
})

process.exit(run.exitCode)
