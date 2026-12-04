import "dotenv/config";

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
