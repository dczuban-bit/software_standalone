
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Fastify from "fastify";
import { prisma } from "../lib/prisma.js";
import { portfolioRoutes } from "./portfolio-routes.js";

describe("Portfolio API routes", () => {
  const app = Fastify();
  const createdInstrumentIds: string[] = [];
  const createdSnapshotIds: string[] = [];

  beforeAll(async () => {
    await app.register(portfolioRoutes, { prefix: "/api" });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();

    for (const snapshotId of createdSnapshotIds) {
      await prisma.portfolioSnapshot.deleteMany({
        where: { id: snapshotId },
      });
    }

    for (const instrumentId of createdInstrumentIds) {
      await prisma.instrument.deleteMany({
        where: { id: instrumentId },
      });
    }
  });

  it("imports a portfolio snapshot through HTTP", async () => {
    const suffix = randomUUID();
    const symbol = `PORT_${suffix}`.toUpperCase();

    const response = await app.inject({
      method: "POST",
      url: "/api/portfolio/snapshots",
      payload: {
        name: `Portfolio test ${suffix}`,
        asOfDate: "2026-11-29",
        source: "API_TEST",
        positions: [
          {
            symbol,
            name: "Portfolio Test Corporation",
            instrumentType: "STOCK",
            exchange: "NASDAQ",
            currency: "USD",
            shareClass: "COMMON",
            accountType: "TFSA",
            quantity: 10,
            marketValue: 2500,
          },
        ],
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().importedPositions).toBe(1);
    expect(response.json().createdInstruments).toBe(1);

    createdSnapshotIds.push(response.json().snapshotId);

    const instrument = await prisma.instrument.findFirstOrThrow({
      where: { symbol, exchange: "NASDAQ" },
    });

    createdInstrumentIds.push(instrument.id);

    expect(instrument.currency).toBe("USD");
  });

  it("rejects malformed portfolio snapshots", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/portfolio/snapshots",
      payload: {
        name: "Invalid test",
        asOfDate: "2026-11-29",
        positions: [],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it("rejects duplicate positions in the same account", async () => {
    const suffix = randomUUID();

    const position = {
      symbol: `DUP_${suffix}`.toUpperCase(),
      name: "Duplicate Test Corporation",
      instrumentType: "STOCK",
      exchange: "NASDAQ",
      currency: "USD",
      accountType: "TFSA",
      quantity: 10,
    };

    const response = await app.inject({
      method: "POST",
      url: "/api/portfolio/snapshots",
      payload: {
        asOfDate: "2026-11-29",
        positions: [position, position],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it("rejects CDR instruments with non-CAD currency", async () => {
    const suffix = randomUUID();

    const response = await app.inject({
      method: "POST",
      url: "/api/portfolio/snapshots",
      payload: {
        asOfDate: "2026-11-29",
        positions: [
          {
            symbol: `CDR_${suffix}`.toUpperCase(),
            name: "CDR Test Corporation",
            instrumentType: "STOCK",
            exchange: "TSX",
            currency: "USD",
            isCdr: true,
            quantity: 10,
          },
        ],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it("rejects conflicting details for an existing instrument", async () => {
    const suffix = randomUUID();
    const symbol = `CONFLICT_${suffix}`.toUpperCase();

    const instrument = await prisma.instrument.create({
      data: {
        symbol,
        name: "Existing Test Corporation",
        instrumentType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
        shareClass: "COMMON",
        isCdr: false,
      },
    });

    createdInstrumentIds.push(instrument.id);

    const response = await app.inject({
      method: "POST",
      url: "/api/portfolio/snapshots",
      payload: {
        asOfDate: "2026-11-29",
        positions: [
          {
            symbol,
            name: "Existing Test Corporation",
            instrumentType: "STOCK",
            exchange: "NASDAQ",
            currency: "CAD",
            shareClass: "COMMON",
            quantity: 10,
          },
        ],
      },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error).toContain("conflicts");
  });


  
  it("compares added, removed and changed holdings across snapshots", async () => {
    const suffix = randomUUID().replaceAll("-", "").toUpperCase();

    const symbols = {
      keep: `KEEP_${suffix}`,
      removed: `REM_${suffix}`,
      added: `ADD_${suffix}`,
    };

    const instruments = await Promise.all(
      Object.entries(symbols).map(async ([key, symbol]) => {
        const instrument = await prisma.instrument.create({
          data: {
            symbol,
            name: `${key} Comparison Test`,
            instrumentType: "STOCK",
            exchange: "NASDAQ",
            currency: "USD",
            isCdr: false,
          },
        });

        createdInstrumentIds.push(instrument.id);
        return [key, instrument] as const;
      }),
    );

    const instrumentMap = Object.fromEntries(instruments);

    const previous = await prisma.portfolioSnapshot.create({
      data: {
        name: "Previous comparison test",
        asOfDate: new Date("2026-01-01"),
        positions: {
          create: [
            {
              instrumentId: instrumentMap.keep.id,
              accountType: "TFSA",
              quantity: 8,
              marketValue: 800,
              portfolioWeight: 10,
              currency: "USD",
            },
            {
              instrumentId: instrumentMap.removed.id,
              accountType: "TFSA",
              quantity: 5,
              marketValue: 500,
              portfolioWeight: 5,
              currency: "USD",
            },
          ],
        },
      },
    });

    const current = await prisma.portfolioSnapshot.create({
      data: {
        name: "Current comparison test",
        asOfDate: new Date("2026-11-29"),
        positions: {
          create: [
            {
              instrumentId: instrumentMap.keep.id,
              accountType: "TFSA",
              quantity: 10,
              marketValue: 1000,
              portfolioWeight: 10,
              currency: "USD",
            },
            {
              instrumentId: instrumentMap.added.id,
              accountType: "TFSA",
              quantity: 3,
              marketValue: 300,
              portfolioWeight: 3,
              currency: "USD",
            },
          ],
        },
      },
    });

    createdSnapshotIds.push(previous.id, current.id);

    const response = await app.inject({
      method: "GET",
      url: `/api/portfolio/snapshots/compare?from=${previous.id}&to=${current.id}`,
    });

    expect(response.statusCode).toBe(200);

    const result = response.json();

    expect(result.summary).toEqual({
      previousHoldings: 2,
      currentHoldings: 2,
      added: 1,
      removed: 1,
      unchanged: 1,
    });

    const kept = result.changes.find(
      (item: { symbol: string }) => item.symbol === symbols.keep,
    );

    expect(kept.status).toBe("UNCHANGED");
    expect(kept.previous.quantity).toBe(8);
    expect(kept.current.quantity).toBe(10);
    expect(kept.quantityChange).toBe(2);
    expect(kept.marketValueChange).toBe(200);
    expect(kept.portfolioWeightChange).toBe(0);

    const added = result.changes.find(
      (item: { symbol: string }) => item.symbol === symbols.added,
    );

    expect(added.status).toBe("ADDED");
    expect(added.previous).toBeNull();

    const removed = result.changes.find(
      (item: { symbol: string }) => item.symbol === symbols.removed,
    );

    expect(removed.status).toBe("REMOVED");
    expect(removed.current).toBeNull();
  });


  it("rejects invalid portfolio comparison requests", async () => {
    const missingIds = await app.inject({
      method: "GET",
      url: "/api/portfolio/snapshots/compare",
    });

    expect(missingIds.statusCode).toBe(400);

    const sameSnapshot = await app.inject({
      method: "GET",
      url: "/api/portfolio/snapshots/compare?from=test&to=test",
    });

    expect(sameSnapshot.statusCode).toBe(400);

    const missingSnapshot = await app.inject({
      method: "GET",
      url: "/api/portfolio/snapshots/compare?from=missing1&to=missing2",
    });

    expect(missingSnapshot.statusCode).toBe(404);
  });


  it("retrieves portfolio snapshots through HTTP", async () => {
    const suffix = randomUUID();
    const symbol = `GET_${suffix}`.toUpperCase();

    const imported = await app.inject({
      method: "POST",
      url: "/api/portfolio/snapshots",
      payload: {
        name: `Retrieval test ${suffix}`,
        asOfDate: "2026-11-29",
        positions: [
          {
            symbol,
            name: "Retrieval Test Corporation",
            instrumentType: "STOCK",
            exchange: "NASDAQ",
            currency: "USD",
            quantity: 5,
            marketValue: 1000,
          },
        ],
      },
    });

    expect(imported.statusCode).toBe(201);

    const snapshotId = imported.json().snapshotId;
    createdSnapshotIds.push(snapshotId);

    const instrument = await prisma.instrument.findFirstOrThrow({
      where: { symbol, exchange: "NASDAQ" },
    });

    createdInstrumentIds.push(instrument.id);

    const response = await app.inject({
      method: "GET",
      url: "/api/portfolio/snapshots",
    });

    expect(response.statusCode).toBe(200);

    const snapshots = response.json();

    expect(
      snapshots.some(
        (snapshot: { id: string }) => snapshot.id === snapshotId,
      ),
    ).toBe(true);

    const retrieved = snapshots.find(
      (snapshot: { id: string }) => snapshot.id === snapshotId,
    );

    expect(retrieved.positions).toHaveLength(1);
    expect(retrieved.positions[0].instrument.symbol).toBe(symbol);
  });
});
