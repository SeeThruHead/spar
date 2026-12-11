import { sparDevtools } from "spar/devtools/vite"
import { sparJsx } from "spar/transform/vite"
import { defineConfig } from "vite"

const backend = process.env["BACKEND"] ?? "http://127.0.0.1:8794"

export default defineConfig({
  plugins: [sparJsx, sparDevtools({ backends: [backend] })],
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  server: {
    host: "0.0.0.0",
    port: Number(process.env["PORT"] ?? 8793),
    strictPort: true,
    allowedHosts: true,
    proxy: { "/rpc": { target: backend, ws: true } },
  },
})
