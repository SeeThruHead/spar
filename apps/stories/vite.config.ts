import { sparJsx } from "spar/transform/vite"
import { defaultClientConditions, defineConfig } from "vite"

export default defineConfig({
  plugins: [sparJsx],
  resolve: { conditions: ["@pleat/source", ...defaultClientConditions] },
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  server: { host: "127.0.0.1", port: 4180 },
})
