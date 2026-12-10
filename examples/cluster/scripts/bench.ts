import { Effect } from "effect"
import { all } from "../src/bench/calls.ts"

const timings = await Effect.runPromise(all)

console.log(JSON.stringify({ runtime: `bun ${Bun.version}`, timings }, null, 2))
