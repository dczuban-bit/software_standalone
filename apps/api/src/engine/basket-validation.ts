import { prisma } from "../lib/prisma.js";
import { inspectInstrumentCurrency } from "./currency-review.js";

export interface InstrumentIdentityConfirmation {
  symbol: string;
  exchange: string | null;
  currency: string | null;
  shareClass: string | null;
  instrumentType: "STOCK" | "ETF";
  isCdr: boolean;
}

export interface BasketValidationMembership {
  id: string;
  basketType: string;
  isAuthorized: boolean;
  instrument: {
    id: string;
    symbol: string;
    name: string;
    isActive: boolean;
    instrumentType: string;
    currency: string | null;
    exchange: string | null;
    isCdr: boolean;
    shareClass: string | null;
  };
}

export interface BasketValidationResult {
  valid: boolean;
  instrumentCount: number;
  stockCount: number;
  etfCount: number;
  errors: string[];
  memberships: BasketValidationMembership[];
}

interface ValidationMembership extends BasketValidationMembership {
  minimumWeight: number | null;
  maximumWeight: number | null;
}

interface MembershipInspection {
  errors: string[];
  stockCount: number;
  etfCount: number;
}

function inspectMemberships(
  memberships: ValidationMembership[],
): MembershipInspection {
  const errors: string[] = [];
  let stockCount = 0;
  let etfCount = 0;

  if (memberships.length === 0) errors.push("The basket contains no instruments.");

  for (const membership of memberships) {
    const instrument = membership.instrument;

    if (!membership.isAuthorized) {
      errors.push(`${instrument.symbol}: instrument identity has not been reviewed and authorized.`);
    }
    if (!instrument.isActive) {
      errors.push(`${instrument.symbol}: instrument is inactive.`);
    }

    if (membership.basketType !== "STOCK" && membership.basketType !== "ETF") {
      errors.push(`${instrument.symbol}: invalid basket type '${membership.basketType}'.`);
    } else if (membership.basketType === "STOCK") {
      stockCount++;
    } else {
      etfCount++;
    }

    if (instrument.instrumentType !== membership.basketType) {
      errors.push(`${instrument.symbol}: instrument type does not match basket type.`);
    }
    if (!instrument.symbol.trim()) errors.push("An instrument has a missing symbol.");
    if (!instrument.name.trim()) errors.push(`${instrument.symbol}: instrument name is missing.`);
    if (!instrument.currency || !/^[A-Z]{3}$/.test(instrument.currency)) {
      errors.push(`${instrument.symbol}: currency is missing or invalid.`);
    }
    if (!instrument.exchange?.trim()) {
      errors.push(`${instrument.symbol}: exchange is missing.`);
    }
    if (instrument.isCdr) {
      if (instrument.currency !== "CAD") {
        errors.push(`${instrument.symbol}: CDR instruments must use CAD currency.`);
      }
      if (!instrument.shareClass?.trim()) {
        errors.push(`${instrument.symbol}: CDR share class is missing.`);
      }
    }

    // Reuse the shared currency review rules so contradictory market/currency
    // identities block validation and activation.
    for (const issue of inspectInstrumentCurrency(instrument)) {
      if (issue.severity === "ERROR") {
        const message = `${instrument.symbol}: ${issue.message}`;
        if (!errors.includes(message)) errors.push(message);
      }
    }

    const hasMinimum = membership.minimumWeight !== null;
    const hasMaximum = membership.maximumWeight !== null;
    if (
      hasMinimum !== hasMaximum ||
      (hasMinimum &&
        hasMaximum &&
        (!Number.isFinite(membership.minimumWeight) ||
          !Number.isFinite(membership.maximumWeight) ||
          membership.minimumWeight! < 0 ||
          membership.maximumWeight! < membership.minimumWeight! ||
          membership.maximumWeight! > 100))
    ) {
      errors.push(`${instrument.symbol}: allocation limits are invalid.`);
    }
  }

  return { errors, stockCount, etfCount };
}

function toValidationResult(
  errors: string[],
  memberships: ValidationMembership[],
  stockCount: number,
  etfCount: number,
): BasketValidationResult {
  return {
    valid: errors.length === 0,
    instrumentCount: memberships.length,
    stockCount,
    etfCount,
    errors,
    memberships: memberships.map((membership) => ({
      id: membership.id,
      basketType: membership.basketType,
      isAuthorized: membership.isAuthorized,
      instrument: membership.instrument,
    })),
  };
}

export async function validateBasket(
  basketVersionId: string,
): Promise<BasketValidationResult> {
  const basket = await prisma.basketVersion.findUnique({
    where: { id: basketVersionId },
    include: {
      memberships: { include: { instrument: true } },
    },
  });

  if (!basket) {
    return toValidationResult(
      ["Basket version was not found."],
      [],
      0,
      0,
    );
  }

  const result = inspectMemberships(basket.memberships);
  return toValidationResult(
    result.errors,
    basket.memberships,
    result.stockCount,
    result.etfCount,
  );
}

function normalizedNullable(value: string | null): string | null {
  return value?.trim().toUpperCase() || null;
}

export async function approveBasketMembership(
  basketVersionId: string,
  membershipId: string,
  confirmation: InstrumentIdentityConfirmation,
): Promise<{ membershipId: string; isAuthorized: true }> {
  return prisma.$transaction(async (tx) => {
    const basket = await tx.basketVersion.findUnique({
      where: { id: basketVersionId },
      select: { id: true, status: true },
    });

    if (!basket) throw new Error("Basket version was not found.");
    if (basket.status !== "DRAFT") {
      throw new Error("Only draft basket versions can be reviewed.");
    }

    const membership = await tx.basketMembership.findFirst({
      where: { id: membershipId, basketVersionId },
      include: { instrument: true },
    });

    if (!membership) throw new Error("Basket membership was not found.");

    const instrument = membership.instrument;
    const matches =
      confirmation.symbol.trim().toUpperCase() === instrument.symbol &&
      normalizedNullable(confirmation.exchange) === normalizedNullable(instrument.exchange) &&
      normalizedNullable(confirmation.currency) === normalizedNullable(instrument.currency) &&
      normalizedNullable(confirmation.shareClass) === normalizedNullable(instrument.shareClass) &&
      confirmation.instrumentType === instrument.instrumentType &&
      confirmation.isCdr === instrument.isCdr;

    if (!matches) {
      throw new Error(
        "Instrument identity confirmation does not match the stored instrument. Review the symbol, exchange, currency, share class, instrument type and CDR status.",
      );
    }

    if (instrument.isCdr && instrument.currency !== "CAD") {
      throw new Error("CDR instruments must use CAD currency.");
    }

    await tx.basketMembership.update({
      where: { id: membership.id },
      data: { isAuthorized: true },
    });

    return { membershipId: membership.id, isAuthorized: true };
  });
}

export async function activateBasket(
  basketVersionId: string,
): Promise<BasketValidationResult> {
  return prisma.$transaction(async (tx) => {
    const basket = await tx.basketVersion.findUnique({
      where: { id: basketVersionId },
      include: { memberships: { include: { instrument: true } } },
    });

    if (!basket) throw new Error("Basket version was not found.");
    if (basket.status !== "DRAFT") {
      throw new Error("Only draft basket versions can be activated.");
    }

    const result = inspectMemberships(basket.memberships);
    if (result.errors.length > 0) {
      throw new Error(`Basket validation failed: ${result.errors.join(" ")}`);
    }

    const now = new Date();
    const previousActiveVersions = await tx.basketVersion.findMany({
      where: {
        name: basket.name,
        status: "ACTIVE",
        id: { not: basket.id },
      },
      select: { id: true },
    });

    for (const previous of previousActiveVersions) {
      await tx.basketVersion.update({
        where: { id: previous.id },
        data: { status: "ARCHIVED", effectiveTo: now },
      });
    }

    await tx.basketVersion.update({
      where: { id: basketVersionId },
      data: {
        status: "ACTIVE",
        effectiveFrom: basket.effectiveFrom ?? now,
        effectiveTo: null,
      },
    });

    return toValidationResult(
      [],
      basket.memberships,
      result.stockCount,
      result.etfCount,
    );
  });
}
