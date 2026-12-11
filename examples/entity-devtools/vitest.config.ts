import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    name: "entity-devtools-example",
    include: ["test/**/*.test.ts"],
  },
})
