import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: [
    "render-spike.spec.ts",
    "editor-host.spec.ts",
    "inline-content.spec.ts",
    "style.spec.ts",
    "frame.spec.ts",
  ],
  globalSetup: "./server.ts",
  fullyParallel: false,
  workers: 1,
  reporter: "line",
  use: {
    baseURL: "http://127.0.0.1:4300",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
