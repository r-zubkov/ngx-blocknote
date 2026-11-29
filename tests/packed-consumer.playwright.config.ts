import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testMatch: "packed-consumer.spec.ts",
  reporter: "line",
  use: { trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      grep: /@basic-edit/,
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      grep: /@basic-edit/,
      use: { ...devices["Desktop Safari"] },
    },
  ],
});
