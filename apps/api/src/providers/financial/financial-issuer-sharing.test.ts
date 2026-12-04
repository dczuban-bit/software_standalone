import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../lib/prisma.js";
import type { SecFinancialDataResult } from "../sec/sec-facts-service.js";
import { persistSecObservations } from "../sec/sec-observation-persistence.js";
import { normalizeIssuerFinancials } from "./financial-normalization-service.js";

describe("issuer-level financial history", () => {
  it("shares normalized history across issuer instruments without duplicating observations", async () => {
    const suffix = randomUUID();
    const cik = Math.floor(
      Math.random() * 9_000_000_000 + 1_000_000_000,
    ).toString();
    const issuer = await prisma.issuer.create({
      data: {
        legalName: `Shared Issuer Test ${suffix}`,
        identifiers: {
          create: {
            provider: "SEC_EDGAR",
            identifierType: "CIK",
            identifierValue: cik,
          },
        },
      },
      select: { id: true },
    });
    const firstInstrument = await prisma.instrument.create({
      data: {
        symbol: `SH1_${suffix}`,
        name: "First Shared Issuer Test Instrument",
        instrumentType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
        issuerId: issuer.id,
      },
      select: { id: true },
    });
    const secondInstrument = await prisma.instrument.create({
      data: {
        symbol: `SH2_${suffix}`,
        name: "Second Shared Issuer Test Instrument",
        instrumentType: "STOCK",
        exchange: "NYSE",
        currency: "USD",
        issuerId: issuer.id,
      },
      select: { id: true },
    });
    const financialData: SecFinancialDataResult = {
      cik,
      entityName: "Shared Issuer Test",
      source: "SEC_EDGAR",
      retrievedAt: "2025-05-02T00:00:00.000Z",
      historyYears: 5,
      coverageStartDate: "2025-01-01",
      isComplete: true,
      observations: [{
        metric: "revenue",
        taxonomy: "us-gaap",
        tag: "RevenueFromContractWithCustomerExcludingAssessedTax",
        value: 100,
        valueDecimal: "100",
        unit: "USD",
        sourceDimensionsJson: null,
        start: "2025-01-01",
        end: "2025-03-31",
        fiscalYear: 2025,
        fiscalPeriod: "Q1",
        form: "10-Q",
        filed: "2025-05-01",
        accessionNumber: `${suffix}-shared-filing`,
      }],
      unavailableMetrics: [],
      limitations: [],
    };

    const firstImport = await persistSecObservations(
      firstInstrument.id,
      financialData,
    );
    const secondImport = await persistSecObservations(
      secondInstrument.id,
      financialData,
    );
    const normalization = await normalizeIssuerFinancials(issuer.id, {
      provider: "SEC_EDGAR",
      completeness: "AUTHORITATIVE",
      observationIds: secondImport.observationIds,
      coverageStartDate: financialData.coverageStartDate,
    });

    const observations = await prisma.financialObservation.findMany({
      where: { issuerId: issuer.id },
      include: { versions: true },
    });
    const firstIssuerId = (await prisma.instrument.findUniqueOrThrow({
      where: { id: firstInstrument.id },
      select: { issuerId: true },
    })).issuerId;
    const secondIssuerId = (await prisma.instrument.findUniqueOrThrow({
      where: { id: secondInstrument.id },
      select: { issuerId: true },
    })).issuerId;
    if (firstIssuerId === null || secondIssuerId === null) {
      throw new Error("Both test instruments must retain their issuer link.");
    }

    const firstHistory = await prisma.normalizedFinancialMetric.findMany({
      where: { period: { issuerId: firstIssuerId } },
      include: { currentRevision: true, period: true },
    });
    const secondHistory = await prisma.normalizedFinancialMetric.findMany({
      where: { period: { issuerId: secondIssuerId } },
      include: { currentRevision: true, period: true },
    });

    expect(firstImport.inserted).toBe(1);
    expect(secondImport.inserted).toBe(0);
    expect(secondImport.alreadyExisted).toBe(1);
    expect(secondImport.observationIds).toEqual(firstImport.observationIds);
    expect(observations).toHaveLength(1);
    expect(observations[0].instrumentId).toBe(firstInstrument.id);
    expect(observations[0].versions).toHaveLength(1);
    expect(firstIssuerId).toBe(issuer.id);
    expect(secondIssuerId).toBe(issuer.id);
    expect(normalization.reportedQuarterlyMetrics).toBe(1);
    expect(firstHistory).toEqual(secondHistory);
    expect(firstHistory[0].currentRevision?.valueDecimal).toBe("100");
  });
});
