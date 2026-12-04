SPDE SEC adapter working-copy patch

These are updated source files from the supplied spde.zip project snapshot.
Copy each file into the matching path in your local repository:

sec-types.ts -> apps/api/src/providers/sec/sec-types.ts
sec-company-service.ts -> apps/api/src/providers/sec/sec-company-service.ts
sec-company-service.test.ts -> apps/api/src/providers/sec/sec-company-service.test.ts
sec-facts-service.ts -> apps/api/src/providers/sec/sec-facts-service.ts
sec-facts-service.test.ts -> apps/api/src/providers/sec/sec-facts-service.test.ts
sec-import-routes.ts -> apps/api/src/routes/sec-import-routes.ts
SPDE-PROJECT-STATUS.md -> docs/SPDE-PROJECT-STATUS.md

No database files, .env files, generated Prisma files, or migrations are included.
No database was modified and no migration was created or applied.

Verification: direct Node smoke checks passed for ticker/exchange resolution,
exchange mismatch rejection, ambiguity rejection, alias normalization and six
expanded financial metrics. Full Vitest and TypeScript build have not run because
the supplied archive did not include the pnpm package store needed to execute
its package shims.
