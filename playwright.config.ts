import { defineConfig } from "@playwright/test";

const baseURL = process.env.UKLAD_APP_ORIGIN;
if (!baseURL || !process.env.UKLAD_TEST_DATABASE_URL) {
  throw new Error(
    "Run the suite via npm run test:server with UKLAD_TEST_DATABASE_URL set.",
  );
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    ...(process.env.UKLAD_TEST_BROWSER_CHANNEL
      ? { channel: process.env.UKLAD_TEST_BROWSER_CHANNEL }
      : {}),
  },
  webServer: {
    command: "node scripts/test-web.mts",
    url: baseURL + "/login",
    ignoreHTTPSErrors: true,
    timeout: 60_000,
  },
});
