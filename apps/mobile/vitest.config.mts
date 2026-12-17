import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/convex/, replacement: path.resolve(import.meta.dirname, "convex") },
      { find: /^@\//, replacement: path.resolve(import.meta.dirname, "src") + "/" },
    ],
  },
  test: { include: ["**/*.test.ts"], exclude: ["node_modules/**"] },
});
