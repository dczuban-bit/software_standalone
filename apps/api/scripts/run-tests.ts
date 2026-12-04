
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const apiRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error(
    "Set DATABASE_URL to a disposable SQLite database before running API tests.",
  );
}

if (/(?:^|[\\/])(?:dev|test)\.db(?:[?#].*)?$/i.test(databaseUrl)) {
  throw new Error(
    "API tests cannot use dev.db or the existing test.db.",
  );
}

const result = spawnSync(
  "pnpm",
  [
    "exec",
    "vitest",
    "run",
    "--no-file-parallelism",
    "--maxWorkers=1",
  ],
  {
    cwd: apiRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  },
);

if (result.error) throw result.error;

process.exitCode = result.status ?? 1;
