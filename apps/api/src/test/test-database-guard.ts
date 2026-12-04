import os from "node:os";
import path from "node:path";

export interface TestDatabaseEnvironment {
  databaseUrl?: string;
  temporaryDirectory?: string;
  runnerMarker?: string;
}

export function assertDisposableTestDatabase(
  environment: TestDatabaseEnvironment,
): void {
  const databaseUrl = environment.databaseUrl?.trim();
  const temporaryDirectory = environment.temporaryDirectory?.trim();

  if (!databaseUrl || !temporaryDirectory) {
    throw new Error(
      "Run API tests through the disposable database test runner.",
    );
  }

  if (environment.runnerMarker !== "1") {
    throw new Error(
      "API tests require the disposable database test runner.",
    );
  }

  const resolvedTemporaryRoot = path.resolve(os.tmpdir());
  const resolvedTemporaryDirectory = path.resolve(temporaryDirectory);
  const expectedDatabasePath = path.resolve(
    resolvedTemporaryDirectory,
    "spde-api-test.sqlite",
  );
  const configuredDatabasePath = databaseUrl.startsWith("file:")
    ? path.resolve(databaseUrl.slice("file:".length))
    : "";
  const normalizeForComparison = (value: string) =>
    process.platform === "win32" ? value.toLowerCase() : value;

  if (
    normalizeForComparison(path.dirname(resolvedTemporaryDirectory)) !==
      normalizeForComparison(resolvedTemporaryRoot) ||
    !path.basename(resolvedTemporaryDirectory).startsWith("spde-api-test-") ||
    normalizeForComparison(configuredDatabasePath) !==
      normalizeForComparison(expectedDatabasePath)
  ) {
    throw new Error(
      "API tests must use the SQLite database created in this run's temporary directory.",
    );
  }
}
