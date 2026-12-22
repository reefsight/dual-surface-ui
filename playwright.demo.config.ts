import { defineConfig } from "@playwright/test";
import browser from "./playwright.config";

// The demo serves an in-memory bundle. A standalone run should also work
// before dist exists, without the separate browser fixture server.
export default defineConfig({
  ...browser,
  webServer: undefined,
  testMatch: "first-use.spec.ts",
  outputDir: "./test-results/demo",
  fullyParallel: false,
  workers: 1,
  // Include cold browser setup on Windows. Keep the normal assertion
  // deadline and zero retries.
  timeout: 120_000,
});
