import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const apiRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const temporaryRoot = path.resolve(os.tmpdir());
const temporaryDatabaseDirectory = mkdtempSync(
  path.join(temporaryRoot, "spde-api-test-"),
);
const temporaryDatabasePath = path.join(
  temporaryDatabaseDirectory,
  "spde-api-test.sqlite",
);
const databaseUrl =
  `file:${temporaryDatabasePath.replace(/\\/g, "/")}`;
const testEnvironment = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  SPDE_TEST_DATABASE_DIR: temporaryDatabaseDirectory,
  SPDE_TEST_RUNNER: "1",
};

function runPnpm(args: string[]): number {
  const result = spawnSync("pnpm", args, {
    cwd: apiRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: testEnvironment,
  });

  if (result.error) throw result.error;
  return result.status ?? 1;
}

function removeTemporaryDatabaseDirectory(): void {
  const resolvedDirectory = path.resolve(temporaryDatabaseDirectory);
  if (
    path.dirname(resolvedDirectory) !== temporaryRoot ||
    !path.basename(resolvedDirectory).startsWith("spde-api-test-")
  ) {
    throw new Error(
      "Refusing to remove a directory not created for this test run.",
    );
  }

  rmSync(resolvedDirectory, { recursive: true, force: true });
}

let exitCode = 1;

try {
  console.log(`Disposable API test database: ${temporaryDatabasePath}`);

  const migrationStatus = runPnpm([
    "exec",
    "prisma",
    "migrate",
    "deploy",
  ]);
  if (migrationStatus !== 0) {
    exitCode = migrationStatus;
  } else {
    exitCode = runPnpm([
      "exec",
      "vitest",
      "run",
      "--no-file-parallelism",
      "--maxWorkers=1",
    ]);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
} finally {
  removeTemporaryDatabaseDirectory();
}

process.exitCode = exitCode;
