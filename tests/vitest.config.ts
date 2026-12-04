import { fileURLToPath } from "node:url";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@r-zubkov/ngx-blocknote": fileURLToPath(
        new URL("../src/public-api.ts", import.meta.url),
      ),
    },
  },
  optimizeDeps: {
    include: [
      "@angular/common",
      "@angular/compiler",
      "@angular/core",
      "@angular/platform-browser",
      "@blocknote/core",
    ],
  },
  test: {
    api: { host: "127.0.0.1" },
    include: ["src/**/*.spec.ts", "tests/browser/**/*.spec.ts"],
    setupFiles: ["tests/browser/setup.ts"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});
