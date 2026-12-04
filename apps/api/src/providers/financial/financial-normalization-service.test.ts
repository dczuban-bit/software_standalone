import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../lib/prisma.js";
import { normalizeIssuerFinancials } from "./financial-normalization-service.js";

interface SourceFactInput {
  accessionNumber: string;
  valueDecimal: string;
  periodStart: string;
  periodEnd: string;
  fiscalPeriod: string;
  filedAt: string;
  versionNumber?: number;
  fingerprint?: string;
  retrievedAt?: string;
}

async function createSourceFact(
  instrumentId: string,
  issuerId: string,
  input: SourceFactInput,
) {
  const observation = await prisma.financialObservation.create({
    data: {
      instrumentId,
      issuerId,
      metric: "revenue",
      taxonomy: "us-gaap",
      tag: "RevenueFromContractWithCustomerExcludingAssessedTax",
      value: Number(input.valueDecimal),
      unit: "USD",
      periodStart: new Date(`${input.periodStart}T00:00:00.000Z`),
      periodEnd: new Date(`${input.periodEnd}T00:00:00.000Z`),
      fiscalYear: 2025,
      fiscalPeriod: input.fiscalPeriod,
      source: "SEC_EDGAR",
      sourceUrl: "https://data.sec.gov/test",
      filingForm: "10-Q",
      accessionNumber: input.accessionNumber,
      filedAt: new Date(`${input.filedAt}T00:00:00.000Z`),
      observationKey: randomUUID(),
    },
    select: { id: true },
  });

  return createSourceVersion(observation.id, input);
}

async function createSourceVersion(
  observationId: string,
  input: SourceFactInput,
) {
  return prisma.financialObservationVersion.create({
    data: {
      observationId,
      versionNumber: input.versionNumber ?? 1,
      contentFingerprint: input.fingerprint ?? randomUUID(),
      valueDecimal: input.valueDecimal,
      precisionStatus: "SOURCE_EXACT",
      currency: "USD",
      unit: "USD",
      periodStart: new Date(`${input.periodStart}T00:00:00.000Z`),
      periodEnd: new Date(`${input.periodEnd}T00:00:00.000Z`),
      fiscalYear: 2025,
      fiscalPeriod: input.fiscalPeriod,
      source: "SEC_EDGAR",
      sourceUrl: "https://data.sec.gov/test",
      filingForm: "10-Q",
      accessionNumber: input.accessionNumber,
      filedAt: new Date(`${input.filedAt}T00:00:00.000Z`),
      retrievedAt: new Date(
        input.retrievedAt ?? `${input.filedAt}T01:00:00.000Z`,
      ),
    },
  });
}

describe("normalizeIssuerFinancials", () => {
  async function createIssuerAndInstrument() {
    const suffix = randomUUID();
    const issuer = await prisma.issuer.create({
      data: {
        legalName: `Financial Reconciliation Test ${suffix}`,
        identifiers: {
          create: {
            provider: "SEC_EDGAR",
            identifierType: "CIK",
            identifierValue: `${Math.floor(Math.random() * 9_000_000_000 + 1_000_000_000)}`,
          },
        },
      },
      select: { id: true },
    });
    const instrument = await prisma.instrument.create({
      data: {
        symbol: `FR_${suffix}`,
        name: "Financial Reconciliation Test Instrument",
        instrumentType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
        issuerId: issuer.id,
      },
      select: { id: true },
    });

    return { issuer, instrument, suffix };
  }

  it("does not withdraw a selection for incomplete input but withdraws an invalid fact authoritatively", async () => {
    const { issuer, instrument, suffix } =
      await createIssuerAndInstrument();
    const source = await createSourceFact(
      instrument.id,
      issuer.id,
      {
        accessionNumber: `${suffix}-q1`,
        valueDecimal: "100",
        periodStart: "2025-01-01",
        periodEnd: "2025-03-31",
        fiscalPeriod: "Q1",
        filedAt: "2025-05-01",
      },
    );

    await normalizeIssuerFinancials(issuer.id);
    await createSourceVersion(source.observationId, {
      accessionNumber: `${suffix}-q1`,
      valueDecimal: "100",
      periodStart: "2025-01-01",
      periodEnd: "2025-01-10",
      fiscalPeriod: "Q1",
      filedAt: "2025-05-01",
      versionNumber: 2,
      fingerprint: `invalid-${suffix}`,
      retrievedAt: "2025-05-03T01:00:00.000Z",
    });

    const incompleteRun = await normalizeIssuerFinancials(issuer.id);
    const metricBeforeAuthoritativeRun =
      await prisma.normalizedFinancialMetric.findFirstOrThrow({
        where: {
          period: {
            issuerId: issuer.id,
            periodKey:
              "DURATION:QUARTERLY:FY2025:Q1:2025-01-01:2025-03-31",
          },
          definition: { key: "revenue" },
          dimensionsKey: "{}",
        },
      });

    expect(incompleteRun.reconciliationStatus).toBe("SKIPPED_INCOMPLETE");
    expect(metricBeforeAuthoritativeRun.currentRevisionId).not.toBeNull();

    const authoritativeRun = await normalizeIssuerFinancials(issuer.id, {
      provider: "SEC_EDGAR",
      completeness: "AUTHORITATIVE",
      observationIds: [source.observationId],
      coverageStartDate: "2025-01-01",
    });
    const invalidatedMetric =
      await prisma.normalizedFinancialMetric.findUniqueOrThrow({
        where: { id: metricBeforeAuthoritativeRun.id },
        include: { revisions: { include: { sources: true } } },
      });

    expect(authoritativeRun.reconciliationStatus).toBe("AUTHORITATIVE");
    expect(authoritativeRun.selectionsWithdrawn).toBe(1);
    expect(invalidatedMetric.currentRevisionId).toBeNull();
    expect(invalidatedMetric.selectionStatus).toBe("WITHDRAWN_INVALID");
    expect(invalidatedMetric.selectionReason).toContain("UNSUPPORTED_DURATION");
    expect(invalidatedMetric.revisions).toHaveLength(1);
    expect(invalidatedMetric.revisions[0].sources).toHaveLength(1);
  });

  it("withdraws a prior period selection when a complete snapshot reclassifies its source fact", async () => {
    const { issuer, instrument, suffix } =
      await createIssuerAndInstrument();
    const original = await createSourceFact(
      instrument.id,
      issuer.id,
      {
        accessionNumber: `${suffix}-filing`,
        valueDecimal: "100",
        periodStart: "2025-01-01",
        periodEnd: "2025-03-31",
        fiscalPeriod: "Q1",
        filedAt: "2025-05-01",
      },
    );
    await normalizeIssuerFinancials(issuer.id);

    const reclassified = await createSourceFact(
      instrument.id,
      issuer.id,
      {
        accessionNumber: `${suffix}-filing`,
        valueDecimal: "125",
        periodStart: "2025-04-01",
        periodEnd: "2025-06-30",
        fiscalPeriod: "Q2",
        filedAt: "2025-05-01",
      },
    );

    const result = await normalizeIssuerFinancials(issuer.id, {
      provider: "SEC_EDGAR",
      completeness: "AUTHORITATIVE",
      observationIds: [reclassified.observationId],
      coverageStartDate: "2025-01-01",
    });
    const previousMetric =
      await prisma.normalizedFinancialMetric.findFirstOrThrow({
        where: {
          period: {
            issuerId: issuer.id,
            periodKey:
              "DURATION:QUARTERLY:FY2025:Q1:2025-01-01:2025-03-31",
          },
          definition: { key: "revenue" },
          dimensionsKey: "{}",
        },
      });
    const currentMetric =
      await prisma.normalizedFinancialMetric.findFirstOrThrow({
        where: {
          period: {
            issuerId: issuer.id,
            periodKey:
              "DURATION:QUARTERLY:FY2025:Q2:2025-04-01:2025-06-30",
          },
          definition: { key: "revenue" },
          dimensionsKey: "{}",
        },
      });

    expect(result.selectionsWithdrawn).toBe(1);
    expect(previousMetric.currentRevisionId).toBeNull();
    expect(previousMetric.selectionStatus).toBe("WITHDRAWN_RECLASSIFIED");
    expect(currentMetric.currentRevisionId).not.toBeNull();
    expect(original.observationId).not.toBe(reclassified.observationId);
  });

  it("withdraws the old dimension identity when an authoritative mapping changes", async () => {
    const { issuer, instrument, suffix } =
      await createIssuerAndInstrument();
    const source = await createSourceFact(
      instrument.id,
      issuer.id,
      {
        accessionNumber: `${suffix}-q1`,
        valueDecimal: "100",
        periodStart: "2025-01-01",
        periodEnd: "2025-03-31",
        fiscalPeriod: "Q1",
        filedAt: "2025-05-01",
      },
    );
    await normalizeIssuerFinancials(issuer.id);

    const mapping = await prisma.financialMetricMapping.findUniqueOrThrow({
      where: {
        provider_sourceNamespace_sourceMetric_sourceUnit: {
          provider: "SEC_EDGAR",
          sourceNamespace: "us-gaap",
          sourceMetric:
            "RevenueFromContractWithCustomerExcludingAssessedTax",
          sourceUnit: "*",
        },
      },
    });

    try {
      await prisma.financialMetricMapping.update({
        where: { id: mapping.id },
        data: { dimensionsKey: '{"scope":"segment","segment":"cloud"}' },
      });

      const result = await normalizeIssuerFinancials(issuer.id, {
        provider: "SEC_EDGAR",
        completeness: "AUTHORITATIVE",
        observationIds: [source.observationId],
        coverageStartDate: "2025-01-01",
      });
      const previousMetric =
        await prisma.normalizedFinancialMetric.findFirstOrThrow({
          where: {
            period: {
              issuerId: issuer.id,
              periodKey:
                "DURATION:QUARTERLY:FY2025:Q1:2025-01-01:2025-03-31",
            },
            definition: { key: "revenue" },
            dimensionsKey: "{}",
          },
        });
      const remappedMetric =
        await prisma.normalizedFinancialMetric.findFirstOrThrow({
          where: {
            period: {
              issuerId: issuer.id,
              periodKey:
                "DURATION:QUARTERLY:FY2025:Q1:2025-01-01:2025-03-31",
            },
            definition: { key: "revenue" },
            dimensionsKey: '{"scope":"segment","segment":"cloud"}',
          },
        });

      expect(result.selectionsWithdrawn).toBe(1);
      expect(previousMetric.currentRevisionId).toBeNull();
      expect(previousMetric.selectionStatus).toBe(
        "WITHDRAWN_RECLASSIFIED",
      );
      expect(remappedMetric.currentRevisionId).not.toBeNull();
    } finally {
      await prisma.financialMetricMapping.update({
        where: { id: mapping.id },
        data: { dimensionsKey: mapping.dimensionsKey },
      });
    }
  });

  it("withdraws a metric absent from a complete snapshot but preserves its revision", async () => {
    const { issuer, instrument, suffix } =
      await createIssuerAndInstrument();
    await createSourceFact(instrument.id, issuer.id, {
      accessionNumber: `${suffix}-q1`,
      valueDecimal: "100",
      periodStart: "2025-01-01",
      periodEnd: "2025-03-31",
      fiscalPeriod: "Q1",
      filedAt: "2025-05-01",
    });
    await normalizeIssuerFinancials(issuer.id);

    const metric = await prisma.normalizedFinancialMetric.findFirstOrThrow({
      where: {
        period: {
          issuerId: issuer.id,
          periodKey:
            "DURATION:QUARTERLY:FY2025:Q1:2025-01-01:2025-03-31",
        },
        definition: { key: "revenue" },
        dimensionsKey: "{}",
      },
      include: { revisions: true },
    });
    const result = await normalizeIssuerFinancials(issuer.id, {
      provider: "SEC_EDGAR",
      completeness: "AUTHORITATIVE",
      observationIds: [],
      coverageStartDate: "2025-01-01",
    });
    const withdrawn = await prisma.normalizedFinancialMetric.findUniqueOrThrow({
      where: { id: metric.id },
      include: { revisions: true },
    });

    expect(result.selectionsWithdrawn).toBe(1);
    expect(withdrawn.currentRevisionId).toBeNull();
    expect(withdrawn.selectionStatus).toBe("WITHDRAWN_UNAVAILABLE");
    expect(withdrawn.revisions).toHaveLength(1);
  });

  it("persists derived revisions, complete provenance, and stable selections idempotently", async () => {
    const suffix = randomUUID();
    const issuer = await prisma.issuer.create({
      data: {
        legalName: `Financial Pipeline Test ${suffix}`,
        identifiers: {
          create: {
            provider: "SEC_EDGAR",
            identifierType: "CIK",
            identifierValue: `${Math.floor(Math.random() * 9_000_000_000 + 1_000_000_000)}`,
          },
        },
      },
      select: { id: true },
    });
    const instrument = await prisma.instrument.create({
      data: {
        symbol: `FN_${suffix}`,
        name: "Financial Pipeline Test Instrument",
        instrumentType: "STOCK",
        exchange: "NASDAQ",
        currency: "USD",
        issuerId: issuer.id,
      },
      select: { id: true },
    });

    await createSourceFact(instrument.id, issuer.id, {
      accessionNumber: `${suffix}-q1`,
      valueDecimal: "100.25",
      periodStart: "2025-01-01",
      periodEnd: "2025-03-31",
      fiscalPeriod: "Q1",
      filedAt: "2025-05-01",
    });
    const q2Version = await createSourceFact(
      instrument.id,
      issuer.id,
      {
        accessionNumber: `${suffix}-q2`,
        valueDecimal: "250.75",
        periodStart: "2025-01-01",
        periodEnd: "2025-06-30",
        fiscalPeriod: "Q2",
        filedAt: "2025-08-01",
      },
    );

    const firstRun = await normalizeIssuerFinancials(issuer.id);

    expect(firstRun.derivedQuarterlyMetrics).toBe(1);
    expect(firstRun.revisionsCreated).toBe(2);
    expect(firstRun.selectionsChanged).toBe(2);

    const q2Metric =
      await prisma.normalizedFinancialMetric.findFirstOrThrow({
        where: {
          period: {
            issuerId: issuer.id,
            periodKey:
              "DURATION:QUARTERLY:FY2025:Q2:2025-04-01:2025-06-30",
          },
          definition: { key: "revenue" },
          dimensionsKey: "{}",
        },
        include: {
          currentRevision: {
            include: {
              sources: {
                include: {
                  observationVersion: {
                    include: { observation: true },
                  },
                },
              },
            },
          },
        },
      });

    expect(q2Metric.selectionStatus).toBe("SELECTED");
    expect(q2Metric.currentRevision?.valueDecimal).toBe("150.5");
    expect(q2Metric.currentRevision?.valueOrigin).toBe("DERIVED");
    expect(q2Metric.currentRevision?.unit).toBe("USD");
    expect(q2Metric.currentRevision?.currency).toBe("USD");
    expect(q2Metric.currentRevision?.sources).toHaveLength(2);
    expect(q2Metric.currentRevision?.sources.map(
      (source) => source.observationVersion.id,
    )).toContain(q2Version.id);
    expect(q2Metric.currentRevision?.sources.map(
      (source) => source.observationVersion.observation.accessionNumber,
    ).sort()).toEqual([`${suffix}-q1`, `${suffix}-q2`].sort());

    const repeatedRun = await normalizeIssuerFinancials(issuer.id);

    expect(repeatedRun.revisionsCreated).toBe(0);
    expect(repeatedRun.revisionsAlreadyExisted).toBe(2);
    expect(repeatedRun.selectionsChanged).toBe(0);
    expect(repeatedRun.selectionsUnchanged).toBe(2);

    const restatedVersion = await createSourceVersion(
      q2Version.observationId,
      {
        accessionNumber: `${suffix}-q2`,
        valueDecimal: "260.75",
        periodStart: "2025-01-01",
        periodEnd: "2025-06-30",
        fiscalPeriod: "Q2",
        filedAt: "2025-08-01",
        versionNumber: 2,
        fingerprint: `restatement-${suffix}`,
        retrievedAt: "2025-08-02T01:00:00.000Z",
      },
    );

    const afterRestatement = await normalizeIssuerFinancials(issuer.id);
    const selectedQ2 = await prisma.normalizedFinancialMetric.findUniqueOrThrow({
      where: { id: q2Metric.id },
      include: { currentRevision: true, revisions: true },
    });

    expect(afterRestatement.revisionsCreated).toBe(1);
    expect(afterRestatement.selectionsChanged).toBe(1);
    expect(selectedQ2.currentRevision?.valueDecimal).toBe("160.5");
    expect(selectedQ2.revisions).toHaveLength(2);
    expect(restatedVersion.valueDecimal).toBe("260.75");
  });
});
