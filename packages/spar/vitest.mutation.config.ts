import { defineConfig } from "vitest/config"
import { sparJsx } from "./src/transform/vite.ts"

const here = new URL(".", import.meta.url).pathname

export default defineConfig({
  plugins: [sparJsx],
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  resolve: {
    alias: [
      { find: /^spar$/, replacement: `${here}src/index.ts` },
      { find: /^spar\/named$/, replacement: `${here}src/render/named.ts` },
      { find: /^spar\/render$/, replacement: `${here}src/render/index.ts` },
      {
        find: /^spar\/render\/(build|host)\/(\w+)$/,
        replacement: `${here}src/render/$1/$2.ts`,
      },
      { find: /^spar\/testing$/, replacement: `${here}src/testing.ts` },
      { find: /^spar\/jsx-(dev-)?runtime$/, replacement: `${here}src/render/jsx-runtime.ts` },
    ],
  },
  test: {
    name: "spar-mutation",
    environment: "happy-dom",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
    exclude: [
      "test/bunBuild.test.ts",
      "test/bunPreload.test.ts",
      "test/minified.test.ts",
      "test/terminalCollected.test.ts",
    ],
    coverage: { enabled: false },
  },
})
