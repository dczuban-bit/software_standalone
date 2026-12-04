import "dotenv/config";
import { assertDisposableTestDatabase } from "./test-database-guard.js";

assertDisposableTestDatabase({
  databaseUrl: process.env.DATABASE_URL,
  temporaryDirectory: process.env.SPDE_TEST_DATABASE_DIR,
  runnerMarker: process.env.SPDE_TEST_RUNNER,
});
