import { sparJsx } from "spar/transform/vite"
import { defineConfig } from "vite"

export default defineConfig({
  root: "src/spar-plain",
  base: "./",
  plugins: [sparJsx],
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  build: { outDir: "../../dist/spar-plain", emptyOutDir: true },
})
