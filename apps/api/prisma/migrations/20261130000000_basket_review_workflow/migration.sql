-- Imported basket memberships must not be implicitly authorized.
-- Existing memberships are deliberately reset to unreviewed and require manual approval.
PRAGMA defer_foreign_keys=ON;

DROP TRIGGER IF EXISTS protect_active_basket_update;
DROP TRIGGER IF EXISTS protect_active_membership_insert;
DROP TRIGGER IF EXISTS protect_active_membership_update;
DROP TRIGGER IF EXISTS protect_active_membership_delete;
DROP TRIGGER IF EXISTS protect_active_instrument_identity;

CREATE TABLE "new_BasketMembership" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "basketVersionId" TEXT NOT NULL,
    "instrumentId" TEXT NOT NULL,
    "basketType" TEXT NOT NULL,
    "assignedSector" TEXT,
    "assignedSubsector" TEXT,
    "allocationGroup" TEXT,
    "minimumWeight" REAL,
    "maximumWeight" REAL,
    "isAuthorized" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "BasketMembership_basketVersionId_fkey"
      FOREIGN KEY ("basketVersionId") REFERENCES "BasketVersion" ("id")
      ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BasketMembership_instrumentId_fkey"
      FOREIGN KEY ("instrumentId") REFERENCES "Instrument" ("id")
      ON DELETE RESTRICT ON UPDATE CASCADE
);

INSERT INTO "new_BasketMembership" (
    "id", "basketVersionId", "instrumentId", "basketType",
    "assignedSector", "assignedSubsector", "allocationGroup",
    "minimumWeight", "maximumWeight", "isAuthorized"
)
SELECT
    "id", "basketVersionId", "instrumentId", "basketType",
    "assignedSector", "assignedSubsector", "allocationGroup",
    "minimumWeight", "maximumWeight", 0
FROM "BasketMembership";

DROP TABLE "BasketMembership";
ALTER TABLE "new_BasketMembership" RENAME TO "BasketMembership";

CREATE UNIQUE INDEX "BasketMembership_basketVersionId_instrumentId_key"
  ON "BasketMembership"("basketVersionId", "instrumentId");
CREATE INDEX "BasketMembership_instrumentId_idx"
  ON "BasketMembership"("instrumentId");

-- An active basket is immutable except for the one-way archival transition.
CREATE TRIGGER protect_active_basket_update
BEFORE UPDATE ON BasketVersion
WHEN OLD.status = 'ACTIVE'
AND NOT (
    NEW.status = 'ARCHIVED'
    AND OLD.effectiveTo IS NULL
    AND NEW.effectiveTo IS NOT NULL
    AND NEW.id = OLD.id
    AND NEW.name = OLD.name
    AND NEW.version = OLD.version
    AND NEW.effectiveFrom IS OLD.effectiveFrom
    AND NEW.notes IS OLD.notes
    AND NEW.createdAt = OLD.createdAt
)
BEGIN
  SELECT RAISE(ABORT, 'Active basket versions are immutable except for archival.');
END;

CREATE TRIGGER protect_active_membership_insert
BEFORE INSERT ON BasketMembership
WHEN EXISTS (
  SELECT 1 FROM BasketVersion
  WHERE id = NEW.basketVersionId AND status = 'ACTIVE'
)
BEGIN
  SELECT RAISE(ABORT, 'Cannot add memberships to an active basket.');
END;

CREATE TRIGGER protect_active_membership_update
BEFORE UPDATE ON BasketMembership
WHEN EXISTS (
  SELECT 1 FROM BasketVersion
  WHERE id = OLD.basketVersionId AND status = 'ACTIVE'
)
BEGIN
  SELECT RAISE(ABORT, 'Cannot modify memberships in an active basket.');
END;

CREATE TRIGGER protect_active_membership_delete
BEFORE DELETE ON BasketMembership
WHEN EXISTS (
  SELECT 1 FROM BasketVersion
  WHERE id = OLD.basketVersionId AND status = 'ACTIVE'
)
BEGIN
  SELECT RAISE(ABORT, 'Cannot delete memberships from an active basket.');
END;
-- Restore instrument identity protection after rebuilding BasketMembership.
CREATE TRIGGER protect_active_instrument_identity
BEFORE UPDATE OF symbol, exchange, currency, shareClass, isCdr, instrumentType
ON Instrument
WHEN EXISTS (
  SELECT 1
  FROM BasketMembership bm
  JOIN BasketVersion bv ON bv.id = bm.basketVersionId
  WHERE bm.instrumentId = OLD.id AND bv.status = 'ACTIVE'
)
BEGIN
  SELECT RAISE(ABORT, 'Cannot change instrument identity while referenced by an active basket.');
END;