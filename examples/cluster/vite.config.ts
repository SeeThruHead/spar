import { sparRender } from "spar/transform/vite"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [sparRender],
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  build: { target: "es2022" },
})
