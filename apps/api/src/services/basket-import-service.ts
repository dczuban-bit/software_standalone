import { prisma } from "../lib/prisma.js";
import {
  importBasket,
  type InstrumentImportRow,
} from "../engine/instrument-import.js";
import { activateBasket } from "../engine/basket-validation.js";

type InstrumentType = "STOCK" | "ETF";

interface InstrumentImport {
  symbol: string;
  name: string;
  instrumentType: InstrumentType;
  exchange: string;
  currency: string;
  shareClass?: string;
  isCdr?: boolean;
}

interface MembershipImport {
  symbol: string;
  exchange: string;
  basketType: InstrumentType;
  assignedSector?: string;
  assignedSubsector?: string;
  allocationGroup?: string;
  minimumWeight?: number;
  maximumWeight?: number;
  /** @deprecated Import authorization is intentionally ignored. */
  isAuthorized?: boolean;
}

interface BasketImport {
  name: string;
  version: number;
  notes?: string;
  effectiveFrom?: Date;
  instruments: InstrumentImport[];
  memberships: MembershipImport[];
}

function normalize(value: string): string {
  return value.trim().toUpperCase();
}

function toAuthoritativeRows(input: BasketImport): InstrumentImportRow[] {
  if (!input.name.trim()) throw new Error("Basket name is required.");
  if (!Number.isInteger(input.version) || input.version < 1) {
    throw new Error("Basket version must be a positive integer.");
  }
  if (input.instruments.length === 0 || input.memberships.length === 0) {
    throw new Error("At least one instrument and membership are required.");
  }

  const instruments = new Map<string, InstrumentImport>();
  for (const item of input.instruments) {
    const symbol = normalize(item.symbol);
    const exchange = normalize(item.exchange);
    const key = `${symbol}|${exchange}`;

    if (!symbol || !exchange || !item.name.trim() || !item.currency.trim()) {
      throw new Error(`Missing required instrument information: ${key}`);
    }
    if (instruments.has(key)) {
      throw new Error(`Duplicate instrument in import: ${key}`);
    }
    instruments.set(key, item);
  }

  const seenMemberships = new Set<string>();
  const rows: InstrumentImportRow[] = input.memberships.map((membership) => {
    const symbol = normalize(membership.symbol);
    const exchange = normalize(membership.exchange);
    const key = `${symbol}|${exchange}`;
    const instrument = instruments.get(key);

    if (!instrument) {
      throw new Error(`Membership references an unimported instrument: ${key}`);
    }
    if (seenMemberships.has(key)) {
      throw new Error(`Duplicate basket membership: ${key}`);
    }
    if (membership.basketType !== instrument.instrumentType) {
      throw new Error(`Basket type does not match instrument type: ${key}`);
    }

    const min = membership.minimumWeight;
    const max = membership.maximumWeight;
    if (min !== undefined && (!Number.isFinite(min) || min < 0 || min > 100)) {
      throw new Error(`Invalid minimum weight for ${key}`);
    }
    if (max !== undefined && (!Number.isFinite(max) || max < 0 || max > 100)) {
      throw new Error(`Invalid maximum weight for ${key}`);
    }
    if (min !== undefined && max !== undefined && min > max) {
      throw new Error(`Minimum weight exceeds maximum weight for ${key}`);
    }

    seenMemberships.add(key);
    return {
      symbol,
      name: instrument.name,
      instrumentType: instrument.instrumentType,
      exchange,
      currency: normalize(instrument.currency),
      shareClass: instrument.shareClass,
      isCdr: instrument.isCdr ?? false,
      basketType: membership.basketType,
      assignedSector: membership.assignedSector,
      assignedSubsector: membership.assignedSubsector,
      allocationGroup: membership.allocationGroup,
      minimumWeight: membership.minimumWeight,
      maximumWeight: membership.maximumWeight,
    };
  });

  return rows;
}

/**
 * Backwards-compatible adapter. All writes are delegated to the authoritative
 * importer, which always creates unapproved memberships. Any legacy
 * isAuthorized input is deliberately discarded.
 */
export async function importBasketVersion(input: BasketImport) {
  const rows = toAuthoritativeRows(input);
  const result = await importBasket({
    basketName: input.name,
    version: input.version,
    notes: input.notes,
    effectiveFrom: input.effectiveFrom,
    rows,
  });

  return {
    id: result.basketVersionId,
    name: result.basketName,
    version: result.version,
    status: "DRAFT" as const,
    instrumentCount: result.importedInstruments + result.existingInstruments,
    membershipCount: result.memberships,
  };
}

/**
 * Backwards-compatible adapter. Activation is delegated to the full validator;
 * the former partial authorization-only checks are no longer used.
 */
export async function activateBasketVersion(id: string) {
  await activateBasket(id);

  const activated = await prisma.basketVersion.findUnique({
    where: { id },
    include: { memberships: true },
  });

  if (!activated || activated.status !== "ACTIVE") {
    throw new Error("Basket activation could not be confirmed.");
  }

  return {
    id: activated.id,
    name: activated.name,
    version: activated.version,
    status: activated.status,
    authorizedInstrumentCount: activated.memberships.filter(
      (membership) => membership.isAuthorized,
    ).length,
  };
}
