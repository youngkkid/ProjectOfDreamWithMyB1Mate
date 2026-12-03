import { spawn } from "node:child_process";

const url = new URL(process.env.UKLAD_APP_ORIGIN!);
const args = [
  "node_modules/next/dist/bin/next",
  "dev",
  "--hostname",
  url.hostname,
  "--port",
  url.port,
  "--experimental-https",
  "--experimental-https-key",
  process.env.UKLAD_TEST_TLS_KEY!,
  "--experimental-https-cert",
  process.env.UKLAD_TEST_TLS_CERT!,
];
const child = spawn(process.execPath, args, { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
