
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const apiRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

const testDatabase = path.join(apiRoot, "prisma", "test.db");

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
    env: {
      ...process.env,
      DATABASE_URL: "file:./prisma/test.db",
    },
  },
);

if (result.error) throw result.error;

process.exitCode = result.status ?? 1;
