import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const database = process.env.UKLAD_TEST_DATABASE_URL;
if (!database)
  throw new Error(
    "Set UKLAD_TEST_DATABASE_URL to an isolated, migrated test database.",
  );

const dir = mkdtempSync(join(tmpdir(), "uklad-test-tls-"));
try {
  const key = join(dir, "server.key");
  const cert = join(dir, "server.crt");
  const openssl = spawnSync(
    "openssl",
    [
      "req",
      "-x509",
      "-nodes",
      "-newkey",
      "rsa:2048",
      "-days",
      "1",
      "-subj",
      "/CN=127.0.0.1",
      "-keyout",
      key,
      "-out",
      cert,
    ],
    { encoding: "utf8" },
  );
  if (openssl.status !== 0)
    throw new Error("Could not generate test certificate", {
      cause: openssl.error ?? openssl.stderr,
    });
  const result = spawnSync(
    process.execPath,
    ["node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(2)],
    {
      env: {
        ...process.env,
        DATABASE_URL: database,
        UKLAD_SERVER: "1",
        UKLAD_APP_ORIGIN:
          "https://127.0.0.1:" + (process.env.UKLAD_TEST_PORT || "3443"),
        UKLAD_TEST_CONSENT: "1",
        UKLAD_EMAIL_TOKEN_KEY: randomBytes(32).toString("hex"),
        UKLAD_TRUSTED_IP_HEADER: "x-uklad-test-ip",
        UKLAD_TEST_TLS_KEY: key,
        UKLAD_TEST_TLS_CERT: cert,
        NEXT_TELEMETRY_DISABLED: "1",
      },
      stdio: "inherit",
    },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(dir, { force: true, recursive: true });
}
