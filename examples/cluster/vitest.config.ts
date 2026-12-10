import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    name: "cluster-example",
    include: ["test/**/*.test.ts"],
  },
})
