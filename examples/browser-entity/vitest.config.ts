import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    name: "browser-entity",
    include: ["test/**/*.test.ts"],
  },
})
