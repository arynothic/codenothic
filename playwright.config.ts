import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: process.env.TEST_APP_URL ?? "http://localhost:3000", trace: "retain-on-failure" },
});
