import { sparJsx } from "spar/transform/vite"
import { defaultServerConditions } from "vite"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [sparJsx],
  oxc: { jsx: { runtime: "automatic", importSource: "spar" } },
  ssr: { resolve: { conditions: ["@pleat/source", ...defaultServerConditions] } },
  test: {
    name: "ui-pleat",
    environment: "node",
    include: ["test/**/*.test.tsx"],
    coverage: {
      enabled: true,
      provider: "istanbul",
      include: ["src/**"],
      reporter: ["text-summary", ["text", { skipFull: true }]],
      thresholds: { lines: 100, branches: 100, functions: 100, statements: 100 },
    },
  },
})
