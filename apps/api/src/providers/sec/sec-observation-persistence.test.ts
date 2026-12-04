
import { randomUUID } from "node:crypto";
import {
  afterEach,
  describe,
  expect,
  it,
} from "vitest";

import { prisma } from "../../lib/prisma.js";
import type {
  SecFactObservation,
  SecFinancialDataResult,
} from "./sec-facts-service.js";
import { persistSecObservations } from "./sec-observation-persistence.js";

const createdInstrumentIds: string[] = [];

async function createTestInstrument(): Promise<string> {
  const suffix = randomUUID();

  const instrument = await prisma.instrument.create({
    data: {
      symbol: `SEC_${suffix}`,
      name: "SEC Persistence Test Corporation",
      instrumentType: "STOCK",
      exchange: "NASDAQ",
      currency: "USD",
    },
  });

  createdInstrumentIds.push(instrument.id);

  return instrument.id;
}

function makeObservation(
  overrides: Partial<SecFactObservation> = {},
): SecFactObservation {
  return {
    metric: "revenue",
    taxonomy: "us-gaap",
    tag: "RevenueFromContractWithCustomerExcludingAssessedTax",
    value: 1000000,
    unit: "USD",
    start: "2025-01-01",
    end: "2025-03-31",
    fiscalYear: 2025,
    fiscalPeriod: "Q1",
    form: "10-Q",
    filed: "2025-05-01",
    accessionNumber: "0000320193-25-000001",
    ...overrides,
  };
}

function makeResult(
  observations: SecFactObservation[],
): SecFinancialDataResult {
  return {
    cik: "0000320193",
    entityName: "Test Corporation",
    source: "SEC_EDGAR",
    retrievedAt: new Date().toISOString(),
    historyYears: 5,
    observations,
    unavailableMetrics: [],
    limitations: [],
  };
}

afterEach(async () => {
  for (const instrumentId of createdInstrumentIds) {
    await prisma.financialObservation.deleteMany({
      where: { instrumentId },
    });

    await prisma.instrument.delete({
      where: { id: instrumentId },
    });
  }

  createdInstrumentIds.length = 0;
});

describe("SEC observation persistence", () => {
  it("inserts observations on the first import", async () => {
    const instrumentId = await createTestInstrument();

    const result = await persistSecObservations(
      instrumentId,
      makeResult([makeObservation()]),
    );

    expect(result.received).toBe(1);
    expect(result.inserted).toBe(1);
    expect(result.alreadyExisted).toBe(0);

    const count = await prisma.financialObservation.count({
      where: { instrumentId },
    });

    expect(count).toBe(1);
  });

  it("does not create duplicates when importing the same observation again", async () => {
    const instrumentId = await createTestInstrument();
    const data = makeResult([makeObservation()]);

    await persistSecObservations(instrumentId, data);

    const secondImport = await persistSecObservations(
      instrumentId,
      data,
    );

    expect(secondImport.inserted).toBe(0);
    expect(secondImport.alreadyExisted).toBe(1);

    const count = await prisma.financialObservation.count({
      where: { instrumentId },
    });

    expect(count).toBe(1);
  });

  it("updates a corrected value without creating a duplicate", async () => {
    const instrumentId = await createTestInstrument();

    await persistSecObservations(
      instrumentId,
      makeResult([makeObservation({ value: 1000000 })]),
    );

    const corrected = await persistSecObservations(
      instrumentId,
      makeResult([makeObservation({ value: 1200000 })]),
    );

    expect(corrected.inserted).toBe(0);
    expect(corrected.alreadyExisted).toBe(1);

    const observations =
      await prisma.financialObservation.findMany({
        where: { instrumentId },
      });

    expect(observations).toHaveLength(1);
    expect(observations[0].value).toBe(1200000);
  });

  it("preserves amended filings as separate observations", async () => {
    const instrumentId = await createTestInstrument();

    const original = makeObservation({
      accessionNumber: "0000320193-25-000001",
    });

    const amended = makeObservation({
      accessionNumber: "0000320193-25-000099",
      filed: "2025-06-01",
      form: "10-Q/A",
      value: 1200000,
    });

    const result = await persistSecObservations(
      instrumentId,
      makeResult([original, amended]),
    );

    expect(result.inserted).toBe(2);
    expect(result.alreadyExisted).toBe(0);

    const observations =
      await prisma.financialObservation.findMany({
        where: { instrumentId },
        orderBy: { filedAt: "asc" },
      });

    expect(observations).toHaveLength(2);
    expect(observations[0].accessionNumber).toBe(
      original.accessionNumber,
    );
    expect(observations[1].accessionNumber).toBe(
      amended.accessionNumber,
    );
  });

  it("rolls back the complete import when an observation is invalid", async () => {
    const instrumentId = await createTestInstrument();

    const valid = makeObservation();

    const invalid = makeObservation({
      accessionNumber: null,
      filed: null,
    });

    await expect(
      persistSecObservations(
        instrumentId,
        makeResult([valid, invalid]),
      ),
    ).rejects.toThrow(
      "requires an accession number or a valid filing date",
    );

    const count = await prisma.financialObservation.count({
      where: { instrumentId },
    });

    expect(count).toBe(0);
  });

  it("rejects an unknown instrument", async () => {
    await expect(
      persistSecObservations(
        randomUUID(),
        makeResult([makeObservation()]),
      ),
    ).rejects.toThrow("Instrument not found");
  });
});
