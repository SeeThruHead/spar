import { sparRender } from "spar/transform/vite"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [sparRender],
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  build: {
    target: "es2022",
    rollupOptions: { input: { main: "index.html", bench: "bench.html" } },
  },
})
