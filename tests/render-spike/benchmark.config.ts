import { defineConfig } from "@playwright/test";
import config from "./playwright.config";

export default defineConfig(config, {
  testMatch: "benchmark.spec.ts",
  timeout: 180_000,
  use: { trace: "off", actionTimeout: 5000 },
});
