import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../lib/prisma.js";
import {
  activateBasket,
  approveBasketMembership,
  validateBasket,
} from "./basket-validation.js";
import { importBasket } from "./instrument-import.js";

describe("Basket validation and activation", () => {
  async function createDraft() {
    const suffix = randomUUID();
    const basket = await importBasket({
      basketName: `VALIDATION_TEST_${suffix}`,
      version: 1,
      rows: [
        { symbol: `VALID_${suffix}`, name: "Valid Corporation", instrumentType: "STOCK", basketType: "STOCK", exchange: "NASDAQ", currency: "USD" },
        { symbol: `VALIDETF_${suffix}`, name: "Valid ETF", instrumentType: "ETF", basketType: "ETF", exchange: "NYSE", currency: "USD" },
      ],
    });
    return basket;
  }

  async function approveAll(basketVersionId: string) {
    const memberships = await prisma.basketMembership.findMany({
      where: { basketVersionId },
      include: { instrument: true },
    });

    for (const membership of memberships) {
      await approveBasketMembership(basketVersionId, membership.id, {
        symbol: membership.instrument.symbol,
        exchange: membership.instrument.exchange,
        currency: membership.instrument.currency,
        shareClass: membership.instrument.shareClass,
        instrumentType: membership.instrument.instrumentType as "STOCK" | "ETF",
        isCdr: membership.instrument.isCdr,
      });
    }
  }

  it("requires explicit review before a complete draft validates", async () => {
    const basket = await createDraft();
    const result = await validateBasket(basket.basketVersionId);

    expect(result.valid).toBe(false);
    expect(result.memberships).toHaveLength(2);
    expect(result.memberships.every((item) => !item.isAuthorized)).toBe(true);
    expect(result.errors.some((error) => error.includes("not been reviewed"))).toBe(true);

    await approveAll(basket.basketVersionId);
    const approved = await validateBasket(basket.basketVersionId);
    expect(approved.valid).toBe(true);
    expect(approved.instrumentCount).toBe(2);
    expect(approved.stockCount).toBe(1);
    expect(approved.etfCount).toBe(1);
    expect(approved.errors).toHaveLength(0);
  });

  it("rejects an identity confirmation that differs from the stored instrument", async () => {
    const basket = await createDraft();
    const membership = await prisma.basketMembership.findFirstOrThrow({
      where: { basketVersionId: basket.basketVersionId },
      include: { instrument: true },
    });

    await expect(approveBasketMembership(basket.basketVersionId, membership.id, {
      symbol: membership.instrument.symbol,
      exchange: membership.instrument.exchange,
      currency: "CAD",
      shareClass: membership.instrument.shareClass,
      instrumentType: "STOCK",
      isCdr: false,
    })).rejects.toThrow("does not match the stored instrument");
  });

  it("rejects an instrument missing currency", async () => {
    const basket = await createDraft();
    const membership = await prisma.basketMembership.findFirstOrThrow({
      where: { basketVersionId: basket.basketVersionId },
      include: { instrument: true },
    });

    await prisma.instrument.update({
      where: { id: membership.instrumentId },
      data: { currency: null },
    });

    const rows = await prisma.basketMembership.findMany({
      where: { basketVersionId: basket.basketVersionId },
      include: { instrument: true },
    });
    for (const row of rows) {
      await approveBasketMembership(basket.basketVersionId, row.id, {
        symbol: row.instrument.symbol,
        exchange: row.instrument.exchange,
        currency: row.instrument.currency,
        shareClass: row.instrument.shareClass,
        instrumentType: row.instrument.instrumentType as "STOCK" | "ETF",
        isCdr: row.instrument.isCdr,
      });
    }

    const result = await validateBasket(basket.basketVersionId);
    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.includes("currency"))).toBe(true);
  });

  it("activates an approved valid basket", async () => {
    const basket = await createDraft();
    await approveAll(basket.basketVersionId);
    const result = await activateBasket(basket.basketVersionId);
    expect(result.valid).toBe(true);

    const saved = await prisma.basketVersion.findUnique({
      where: { id: basket.basketVersionId },
    });
    expect(saved?.status).toBe("ACTIVE");
    expect(saved?.effectiveFrom).not.toBeNull();
  });

  it("does not activate an unapproved basket", async () => {
    const basket = await createDraft();
    await expect(activateBasket(basket.basketVersionId)).rejects.toThrow(
      "Basket validation failed",
    );
    const saved = await prisma.basketVersion.findUnique({
      where: { id: basket.basketVersionId },
    });
    expect(saved?.status).toBe("DRAFT");
  });

  it("archives the previous active version when activating a replacement", async () => {
    const suffix = randomUUID();
    const first = await importBasket({
      basketName: `VERSION_TEST_${suffix}`,
      version: 1,
      rows: [{ symbol: `VER_${suffix}`, name: "Version Corp", instrumentType: "STOCK", basketType: "STOCK", exchange: "NASDAQ", currency: "USD" }],
    });
    await approveAll(first.basketVersionId);
    await activateBasket(first.basketVersionId);

    const second = await importBasket({
      basketName: `VERSION_TEST_${suffix}`,
      version: 2,
      rows: [{ symbol: `VER2_${suffix}`, name: "Version Two Corp", instrumentType: "STOCK", basketType: "STOCK", exchange: "NASDAQ", currency: "USD" }],
    });
    await approveAll(second.basketVersionId);
    await activateBasket(second.basketVersionId);

    const [oldVersion, newVersion] = await Promise.all([
      prisma.basketVersion.findUnique({ where: { id: first.basketVersionId } }),
      prisma.basketVersion.findUnique({ where: { id: second.basketVersionId } }),
    ]);
    expect(oldVersion?.status).toBe("ARCHIVED");
    expect(oldVersion?.effectiveTo).not.toBeNull();
    expect(newVersion?.status).toBe("ACTIVE");
  });

  it("does not reactivate an already active basket", async () => {
    const basket = await createDraft();
    await approveAll(basket.basketVersionId);
    await activateBasket(basket.basketVersionId);
    await expect(activateBasket(basket.basketVersionId)).rejects.toThrow(
      "Only draft basket versions can be activated.",
    );
  });
});
