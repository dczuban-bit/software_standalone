import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { assertDisposableTestDatabase } from "./test-database-guard.js";

describe("assertDisposableTestDatabase", () => {
  const temporaryDirectory = path.join(
    os.tmpdir(),
    "spde-api-test-example",
  );
  const databasePath = path.join(
    temporaryDirectory,
    "spde-api-test.sqlite",
  ).replace(/\\/g, "/");

  it("accepts only the runner-owned SQLite database path", () => {
    expect(() => assertDisposableTestDatabase({
      databaseUrl: `file:${databasePath}`,
      temporaryDirectory,
      runnerMarker: "1",
    })).not.toThrow();
  });

  it("rejects known repository databases and unowned database paths", () => {
    expect(() => assertDisposableTestDatabase({
      databaseUrl: "file:./dev.db",
      temporaryDirectory,
      runnerMarker: "1",
    })).toThrow();

    expect(() => assertDisposableTestDatabase({
      databaseUrl: "file:./some-other.sqlite",
      temporaryDirectory,
      runnerMarker: "1",
    })).toThrow();

    expect(() => assertDisposableTestDatabase({
      databaseUrl: "file:./prisma/test.db",
    })).toThrow();
  });
});
