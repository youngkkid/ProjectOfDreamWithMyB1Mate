import { setTimeout as wait } from "node:timers/promises";
import { db } from "../server/db.ts";
import { mailWorker } from "../server/mail.ts";

const worker = mailWorker();
let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    stopping = true;
  });
}

try {
  while (!stopping) {
    if (!(await worker.sendNext())) await wait(500);
  }
} finally {
  worker.close();
  await db().end();
}
