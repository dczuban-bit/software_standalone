
-- Prevent changes to active basket versions.
CREATE TRIGGER protect_active_basket_update
BEFORE UPDATE ON BasketVersion
WHEN OLD.status = 'ACTIVE'
BEGIN
  SELECT RAISE(ABORT, 'Active basket versions are immutable.');
END;

CREATE TRIGGER protect_active_basket_delete
BEFORE DELETE ON BasketVersion
WHEN OLD.status = 'ACTIVE'
BEGIN
  SELECT RAISE(ABORT, 'Active basket versions cannot be deleted.');
END;

-- Prevent membership changes on active baskets.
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

-- Protect instrument identity fields used by active baskets.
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
