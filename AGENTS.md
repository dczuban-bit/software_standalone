# SPDE project instructions

Read docs/SPDE-PROJECT-STATUS.md before substantial work. Inspect relevant source, tests, Prisma schema, and migrations. The status document records agreed methodology and an implementation snapshot; code is authoritative for what currently runs.

Preserve the established SPDE methodology and portfolio rules in the status document. Do not invent requirements or change scores, thresholds, allocations, instrument identity, or BUY/SELL guardrails without explicit user approval. Keep category scores separate, explain missing data, and never fabricate financial information.

Only explicitly user-authorized basket memberships are eligible for assessment. **Basket memberships must never be automatically authorized.** Basket imports must leave every membership unauthorized. Portfolio snapshots and discovered instruments do not grant basket membership. Never assume older holdings or watchlists are current; use only user-confirmed holdings and their as-of date.

Do not execute trades or make automatic final investment decisions. Preserve historical basket versions and existing database records. Treat symbol, exchange, currency, share class, instrument type, and CDR status as distinct identity fields requiring review.

Before database work, follow the exact dev/test separation and safety procedures in the status document. Do not point tests at dev.db, migrate the test database, or use destructive database commands. Keep changes focused, run relevant checks only when permitted, and update the status document when requirements or verified implementation milestones change.
