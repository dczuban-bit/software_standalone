import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../lib/prisma.js";
import { importBasket } from "./instrument-import.js";

describe("Instrument and basket import", () => {
  it("imports a new stock as an unapproved basket membership", async () => {
    const suffix = randomUUID();
    const symbol = `TEST_${suffix}`;

    const result = await importBasket({
      basketName: `TEST_STOCKS_${suffix}`,
      version: 1,
      rows: [{
        symbol,
        name: "Test Corporation",
        instrumentType: "STOCK",
        basketType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
      }],
    });

    expect(result.importedInstruments).toBe(1);
    expect(result.existingInstruments).toBe(0);
    expect(result.memberships).toBe(1);

    const membership = await prisma.basketMembership.findFirst({
      where: { basketVersionId: result.basketVersionId },
    });
    expect(membership?.isAuthorized).toBe(false);
  });

  it("rejects duplicate rows", async () => {
    const symbol = `TEST_${randomUUID()}`;
    await expect(importBasket({
      basketName: `DUPLICATE_TEST_${randomUUID()}`,
      version: 1,
      rows: [
        { symbol, name: "Test Corporation", instrumentType: "STOCK", basketType: "STOCK", exchange: "NASDAQ" },
        { symbol, name: "Test Corporation", instrumentType: "STOCK", basketType: "STOCK", exchange: "NASDAQ" },
      ],
    })).rejects.toThrow("duplicate instrument");
  });

  it("rejects invalid allocation weights", async () => {
    await expect(importBasket({
      basketName: `INVALID_WEIGHT_${randomUUID()}`,
      version: 1,
      rows: [{
        symbol: `TEST_${randomUUID()}`,
        name: "Test Corporation",
        instrumentType: "STOCK",
        basketType: "STOCK",
        minimumWeight: 8,
        maximumWeight: 4,
      }],
    })).rejects.toThrow("minimum weight exceeds maximum weight");
  });

  it("reuses an existing instrument without duplicating it", async () => {
    const symbol = `EXIST_${randomUUID().toUpperCase()}`;
    await prisma.instrument.create({
      data: {
        symbol,
        name: "Existing Corporation",
        instrumentType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
      },
    });

    const result = await importBasket({
      basketName: `EXISTING_TEST_${randomUUID()}`,
      version: 1,
      rows: [{
        symbol,
        name: "Existing Corporation",
        instrumentType: "STOCK",
        basketType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
      }],
    });

    expect(result.existingInstruments).toBe(1);
    expect(result.importedInstruments).toBe(0);
    expect(await prisma.instrument.count({ where: { symbol } })).toBe(1);
  });

  it("rejects conflicting currency or share-class details", async () => {
    const symbol = `CONFLICT_${randomUUID().toUpperCase()}`;
    const basketCountBefore = await prisma.basketVersion.count();
    await prisma.instrument.create({
      data: {
        symbol,
        name: "Conflict Corporation",
        instrumentType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
      },
    });

    await expect(importBasket({
      basketName: `CONFLICT_TEST_${randomUUID()}`,
      version: 1,
      rows: [{
        symbol,
        name: "Conflict Corporation",
        instrumentType: "STOCK",
        basketType: "STOCK",
        exchange: "NASDAQ",
        currency: "CAD",
      }],
    })).rejects.toThrow("conflicting instrument details");

    expect(await prisma.basketVersion.count()).toBe(basketCountBefore);
  });

  it("rolls back the entire import when a later row fails", async () => {
    const suffix = randomUUID().toUpperCase();
    const existingSymbol = `ROLLBACK_${suffix}`;
    const newSymbol = `NEW_${suffix}`;

    await prisma.instrument.create({
      data: {
        symbol: existingSymbol,
        name: "Rollback Corporation",
        instrumentType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
      },
    });
    const instrumentCountAfterSetup = await prisma.instrument.count();
    const basketCountBefore = await prisma.basketVersion.count();

    await expect(importBasket({
      basketName: `ROLLBACK_TEST_${suffix}`,
      version: 1,
      rows: [
        { symbol: newSymbol, name: "New Corporation", instrumentType: "STOCK", basketType: "STOCK", exchange: "NYSE", currency: "USD" },
        { symbol: existingSymbol, name: "Rollback Corporation", instrumentType: "STOCK", basketType: "STOCK", exchange: "NASDAQ", currency: "CAD" },
      ],
    })).rejects.toThrow("conflicting instrument details");

    expect(await prisma.instrument.count()).toBe(instrumentCountAfterSetup);
    expect(await prisma.basketVersion.count()).toBe(basketCountBefore);
    expect(await prisma.instrument.findFirst({ where: { symbol: newSymbol } })).toBeNull();
  });
});
