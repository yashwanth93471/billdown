import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    // A lowercase drive letter in the cwd (VS Code's default on Windows) makes
    // the default pool load Vitest twice; vmThreads is unaffected.
    pool: process.platform === "win32" ? "vmThreads" : "forks",
  },
});
