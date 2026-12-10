import { sparJsx, sparRender } from "spar/transform/vite"
import { build } from "vite"

const root = new URL("..", import.meta.url).pathname

const entries = [
  {
    name: "Spar render core, one SubscriptionRef counter",
    entry: `${root}scripts/entry-render.ts`,
    plugin: sparRender,
  },
  {
    name: "+ browser-entity, one local Counter entity",
    entry: `${root}scripts/entry-local.ts`,
    plugin: sparRender,
  },
  {
    name: "+ the Counter proxied to a server over WebSocket",
    entry: `${root}scripts/entry-remote.ts`,
    plugin: sparRender,
  },
  { name: "The whole spike page (entities)", entry: `${root}src/main.ts`, plugin: sparRender },
  {
    name: "The same page in today's Spar (Store, Query, RPC)",
    entry: `${root}../cluster-today/src/main.ts`,
    plugin: sparJsx,
  },
] as const

const sizeOf = async (entry: (typeof entries)[number]) => {
  const result = await build({
    configFile: false,
    logLevel: "silent",
    plugins: [entry.plugin],
    oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
    build: { write: false, target: "es2022", rollupOptions: { input: entry.entry } },
  })
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((one) =>
    "output" in one ? one.output : [],
  )
  const code = outputs.flatMap((chunk) => (chunk.type === "chunk" ? [chunk.code] : [])).join("")
  return {
    name: entry.name,
    kb: Math.round(code.length / 102.4) / 10,
    gzipKb: Math.round(Bun.gzipSync(code).length / 102.4) / 10,
  }
}

const sizes = await Promise.all(entries.map(sizeOf))

console.log(JSON.stringify(sizes, null, 2))
