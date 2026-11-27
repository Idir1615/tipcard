import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests de bout en bout (réseau réel) : séparés des tests rapides de « npm test ».
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: { include: ["tests/e2e/**/*.test.ts"], testTimeout: 20_000 },
});
