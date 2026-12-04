
import "dotenv/config";
import Database from "better-sqlite3";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const apiRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

const databases = {
  dev: path.join(apiRoot, "dev.db"),
  test: path.join(apiRoot, "prisma", "test.db"),
} as const;

type Target = keyof typeof databases;

function getTarget(args: string[]): Target {
  const index = args.indexOf("--target");
  const value = index >= 0 ? args[index + 1] : undefined;

  if (value !== "dev" && value !== "test") {
    throw new Error(
      'Specify a database with --target dev or --target test.',
    );
  }

  return value;
}

function getDatabasePath(target: Target): string {
  return databases[target];
}

function showStatus(target: Target): void {
  const file = getDatabasePath(target);

  console.log(`Database target: ${target}`);
  console.log(`Database path:   ${file}`);

  if (!existsSync(file)) {
    throw new Error("Database file does not exist. Nothing was changed.");
  }

  const db = new Database(file, { readonly: true });

  try {
    const integrity = db.pragma("integrity_check") as Array<{
      integrity_check: string;
    }>;

    const migrations = db
      .prepare(
        `SELECT migration_name, finished_at, rolled_back_at
         FROM _prisma_migrations
         ORDER BY started_at`,
      )
      .all() as Array<{
        migration_name: string;
        finished_at: string | null;
        rolled_back_at: string | null;
      }>;

    const foreignKeys = db.pragma("foreign_key_check") as unknown[];

    console.log(`Integrity:       ${integrity[0]?.integrity_check ?? "unknown"}`);
    console.log(`Migrations:      ${migrations.length}`);
    console.log(`Foreign key errors: ${foreignKeys.length}`);

    for (const migration of migrations) {
      const status = migration.finished_at
        ? "applied"
        : migration.rolled_back_at
          ? "rolled back"
          : "incomplete";

      console.log(`  ${status}: ${migration.migration_name}`);
    }

    if (
      integrity[0]?.integrity_check !== "ok" ||
      foreignKeys.length > 0
    ) {
      throw new Error("Database verification failed.");
    }

    if (
      migrations.some(
        (migration) =>
          !migration.finished_at && !migration.rolled_back_at,
      )
    ) {
      throw new Error("An incomplete migration was found.");
    }
  } finally {
    db.close();
  }
}

function backup(target: Target): string {
  const source = getDatabasePath(target);

  if (!existsSync(source)) {
    throw new Error(`Cannot back up missing database: ${source}`);
  }

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  const destination = `${source}.${timestamp}.bak`;

  copyFileSync(source, destination);

  console.log(`Backup created: ${destination}`);
  return destination;
}

function migrateDevelopmentDatabase(): void {
  const target: Target = "dev";
  const databasePath = getDatabasePath(target);

  if (!existsSync(databasePath)) {
    throw new Error(`Development database not found: ${databasePath}`);
  }

  console.log("Migration target: DEVELOPMENT DATABASE ONLY");
  console.log(`Database path: ${databasePath}`);

  backup(target);

  const result = spawnSync(
    "pnpm",
    ["exec", "prisma", "migrate", "deploy"],
    {
      cwd: apiRoot,
      stdio: "inherit",
      shell: process.platform === "win32",
      env: {
        ...process.env,
        DATABASE_URL: "file:./dev.db",
      },
    },
  );

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Prisma migration failed with status ${result.status}`);
  }

  console.log("Development database migration completed.");
}

function main(): void {
  const [command, ...args] = process.argv.slice(2);

  switch (command) {
    case "status": {
      showStatus(getTarget(args));
      break;
    }

    case "verify": {
      showStatus(getTarget(args));
      console.log("Database verification passed.");
      break;
    }

    case "backup": {
      backup(getTarget(args));
      break;
    }

    case "migrate-dev": {
      if (!args.includes("--target") || getTarget(args) !== "dev") {
        throw new Error(
          "Migrations are restricted to --target dev.",
        );
      }

      migrateDevelopmentDatabase();
      break;
    }

    default:
      throw new Error(
        "Usage: status | verify | backup | migrate-dev --target dev",
      );
  }
}

try {
  main();
} catch (error) {
  console.error(
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
}
