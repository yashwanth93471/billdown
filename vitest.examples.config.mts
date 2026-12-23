import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["scripts/print-examples.ts"],
    environment: "node",
    pool: process.platform === "win32" ? "vmThreads" : "forks",
  },
});
