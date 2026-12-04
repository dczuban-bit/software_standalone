
import { randomUUID } from "node:crypto";
import {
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

function randomCik(): string {
  const uuidHex = randomUUID().replace(/-/g, "");
  const value = 1_000_000_000n +
    BigInt(`0x${uuidHex}`) % 9_000_000_000n;
  return value.toString();
}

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

  return instrument.id;
}

function makeObservation(
  overrides: Partial<SecFactObservation> = {},
): SecFactObservation {
  return {
    metric: "revenue",
    taxonomy: "us-gaap",
    tag: "RevenueFromContractWithCustomerExcludingAssessedTax",
    value: overrides.value ?? 1000000,
    valueDecimal: String(overrides.value ?? 1000000),
    unit: "USD",
    sourceDimensionsJson: null,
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
  const coverageStart = new Date();
  coverageStart.setUTCFullYear(coverageStart.getUTCFullYear() - 5);

  return {
    cik: randomCik(),
    entityName: "Test Corporation",
    source: "SEC_EDGAR",
    retrievedAt: new Date().toISOString(),
    historyYears: 5,
    coverageStartDate: coverageStart.toISOString().slice(0, 10),
    isComplete: true,
    observations,
    unavailableMetrics: [],
    limitations: [],
  };
}

async function persist(
  instrumentId: string,
  result: SecFinancialDataResult,
) {
  return persistSecObservations(instrumentId, result);
}

describe("SEC observation persistence", () => {
  it("inserts observations on the first import", async () => {
    const instrumentId = await createTestInstrument();

    const result = await persist(
      instrumentId,
      makeResult([makeObservation()]),
    );

    expect(result.received).toBe(1);
    expect(result.inserted).toBe(1);
    expect(result.alreadyExisted).toBe(0);
    expect(result.versionsInserted).toBe(1);
    expect(result.versionsAlreadyExisted).toBe(0);
    expect(result.observationIds).toHaveLength(1);

    const count = await prisma.financialObservation.count({
      where: { instrumentId },
    });

    expect(count).toBe(1);

    const observation = await prisma.financialObservation.findFirstOrThrow({
      where: { instrumentId },
    });
    const versionCount = await prisma.financialObservationVersion.count({
      where: { observationId: observation.id },
    });
    expect(versionCount).toBe(1);
  });

  it("does not create duplicates when importing the same observation again", async () => {
    const instrumentId = await createTestInstrument();
    const data = makeResult([makeObservation()]);

    const firstImport = await persist(instrumentId, data);

    const secondImport = await persist(instrumentId, data);

    expect(secondImport.inserted).toBe(0);
    expect(secondImport.alreadyExisted).toBe(1);
    expect(secondImport.versionsInserted).toBe(0);
    expect(secondImport.versionsAlreadyExisted).toBe(1);
    expect(secondImport.observationIds).toEqual(
      firstImport.observationIds,
    );

    const count = await prisma.financialObservation.count({
      where: { instrumentId },
    });

    expect(count).toBe(1);
  });

  it("appends a changed source version without modifying the observation", async () => {
    const instrumentId = await createTestInstrument();

    const originalData = makeResult([
      makeObservation({ value: 1000000 }),
    ]);
    await persist(instrumentId, originalData);

    const correctedData = {
      ...originalData,
      retrievedAt: new Date(Date.now() + 1000).toISOString(),
      observations: [makeObservation({ value: 1200000 })],
    };
    const corrected = await persist(
      instrumentId,
      correctedData,
    );

    expect(corrected.inserted).toBe(0);
    expect(corrected.alreadyExisted).toBe(1);
    expect(corrected.versionsInserted).toBe(1);
    expect(corrected.versionsAlreadyExisted).toBe(0);

    const observations =
      await prisma.financialObservation.findMany({
        where: { instrumentId },
      });

    expect(observations).toHaveLength(1);
    expect(observations[0].value).toBe(1000000);

    const versions = await prisma.financialObservationVersion.findMany({
      where: { observationId: observations[0].id },
      orderBy: { versionNumber: "asc" },
    });

    expect(versions).toHaveLength(2);
    expect(versions.map((version) => version.valueDecimal)).toEqual([
      "1000000",
      "1200000",
    ]);
    expect(versions.map((version) => version.versionNumber)).toEqual([1, 2]);

    await expect(
      prisma.financialObservationVersion.update({
        where: { id: versions[0].id },
        data: { valueDecimal: "9999999" },
      }),
    ).rejects.toThrow();
    await expect(
      prisma.financialObservation.update({
        where: { id: observations[0].id },
        data: { value: 9999999 },
      }),
    ).rejects.toThrow();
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

    const result = await persist(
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
    expect(observations[0].issuerId).toBe(observations[1].issuerId);

    const versions = await prisma.financialObservationVersion.findMany({
      where: { observationId: { in: observations.map(({ id }) => id) } },
    });
    expect(versions).toHaveLength(2);
    expect(versions.map((version) => version.accessionNumber).sort())
      .toEqual([original.accessionNumber, amended.accessionNumber].sort());
  });

  it("rolls back the complete import when an observation is invalid", async () => {
    const instrumentId = await createTestInstrument();

    const valid = makeObservation();

    const invalid = makeObservation({
      accessionNumber: null,
      filed: null,
    });

    await expect(
      persist(instrumentId, makeResult([valid, invalid])),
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
      persist(randomUUID(), makeResult([makeObservation()])),
    )
      .rejects.toThrow("Instrument not found");
  });
});
