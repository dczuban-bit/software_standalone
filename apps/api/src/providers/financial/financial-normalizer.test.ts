import { describe, expect, it } from "vitest";
import {
  normalizeFinancialFacts,
  type FinancialNormalizationFact,
} from "./financial-normalizer.js";

function fact(
  overrides: Partial<FinancialNormalizationFact> = {},
): FinancialNormalizationFact {
  const index = overrides.observationId ?? "observation-1";
  return {
    observationId: index,
    observationVersionId: `${index}-version-1`,
    contentFingerprint: `${index}-fingerprint`,
    precisionStatus: "SOURCE_EXACT",
    issuerId: "issuer-1",
    provider: "SEC_EDGAR",
    sourceNamespace: "us-gaap",
    sourceMetric: "RevenueFromContractWithCustomerExcludingAssessedTax",
    valueDecimal: "100",
    unit: "USD",
    currency: "USD",
    periodStart: "2025-01-01",
    periodEnd: "2025-03-31",
    fiscalYear: 2025,
    fiscalPeriod: "Q1",
    filingForm: "10-Q",
    accessionNumber: "accession-1",
    filedAt: "2025-05-01",
    retrievedAt: "2025-05-02T00:00:00.000Z",
    sourceDimensionsJson: null,
    metricDefinitionId: "revenue-definition",
    metricKey: "revenue",
    expectedPeriodKind: "DURATION",
    valueKind: "CURRENCY_AMOUNT",
    canonicalUnit: null,
    signConvention: "PRESERVE_REPORTED_SIGN",
    dimensionsKey: "{}",
    dimensionMappingJson: null,
    providerPriority: 0,
    mappingPriority: 0,
    ...overrides,
  };
}

function selectedCandidate(
  facts: FinancialNormalizationFact[],
  selectionIndex = 0,
) {
  const result = normalizeFinancialFacts(facts);
  const selection = result.selections[selectionIndex];

  return {
    result,
    candidate: selection?.candidate ?? null,
    selection,
  };
}

describe("normalizeFinancialFacts", () => {
  it("normalizes annual duration metrics independently from instant facts", () => {
    const annual = fact({
      observationId: "annual",
      valueDecimal: "9123372036854000123.07",
      periodStart: "2025-01-01",
      periodEnd: "2025-12-31",
      fiscalPeriod: "FY",
      filingForm: "10-K",
      accessionNumber: "annual-accession",
      filedAt: "2026-02-01",
    });
    const instant = fact({
      observationId: "instant",
      metricDefinitionId: "assets-definition",
      metricKey: "totalAssets",
      expectedPeriodKind: "INSTANT",
      valueKind: "CURRENCY_AMOUNT",
      periodStart: null,
      periodEnd: "2025-12-31",
      fiscalPeriod: "FY",
    });

    const result = normalizeFinancialFacts([annual, instant]);

    expect(result.candidates).toHaveLength(2);
    expect(result.candidates.map((candidate) => [
      candidate.period.periodKind,
      candidate.period.durationType,
      candidate.valueDecimal,
    ])).toEqual([
      ["DURATION", "ANNUAL", "9123372036854000123.07"],
      ["INSTANT", null, "100"],
    ]);
    expect(result.candidates[1].period.periodKey).toBe("INSTANT:2025-12-31");
  });

  it("keeps basic and diluted EPS as different dimension identities", () => {
    const basic = fact({
      observationId: "eps-basic",
      metricDefinitionId: "eps-definition",
      metricKey: "eps",
      valueKind: "CURRENCY_PER_SHARE",
      valueDecimal: "1.25",
      unit: "USD/shares",
      dimensionsKey: '{"basis":"BASIC"}',
    });
    const diluted = fact({
      observationId: "eps-diluted",
      metricDefinitionId: "eps-definition",
      metricKey: "eps",
      valueKind: "CURRENCY_PER_SHARE",
      valueDecimal: "1.20",
      unit: "USD/shares",
      dimensionsKey: '{"basis":"diluted"}',
    });

    const result = normalizeFinancialFacts([basic, diluted]);

    expect(result.candidates.map((candidate) => candidate.dimensionsKey))
      .toEqual(['{"basis":"basic"}', '{"basis":"diluted"}']);
    expect(result.selections).toHaveLength(2);
  });

  it("keeps consolidated and segment revenue as separate dimensions", () => {
    const consolidated = fact({
      observationId: "revenue-consolidated",
      dimensionsKey: '{"scope":"consolidated"}',
    });
    const segment = fact({
      observationId: "revenue-segment",
      valueDecimal: "40",
      dimensionsKey: '{"segment":"cloud","scope":"segment"}',
    });

    const result = normalizeFinancialFacts([consolidated, segment]);

    expect(result.candidates.map((candidate) => candidate.dimensionsKey))
      .toEqual([
        '{"scope":"consolidated"}',
        '{"scope":"segment","segment":"cloud"}',
      ]);
    expect(result.selections).toHaveLength(2);
  });

  it("normalizes directly reported standalone quarters", () => {
    const standalone = fact({
      observationId: "standalone-q2",
      valueDecimal: "123.45",
      periodStart: "2025-04-01",
      periodEnd: "2025-06-30",
      fiscalPeriod: "Q2",
    });

    const { candidate } = selectedCandidate([standalone]);

    expect(candidate?.period.durationType).toBe("QUARTERLY");
    expect(candidate?.period.fiscalQuarter).toBe(2);
    expect(candidate?.valueOrigin).toBe("REPORTED");
    expect(candidate?.valueDecimal).toBe("123.45");
  });

  it("derives standalone quarters from cumulative values with exact provenance", () => {
    const cumulative = [
      fact({
        observationId: "q1",
        valueDecimal: "0.3",
        accessionNumber: "q1-accession",
      }),
      fact({
        observationId: "q2-ytd",
        valueDecimal: "0.7",
        periodEnd: "2025-06-30",
        fiscalPeriod: "Q2",
        accessionNumber: "q2-accession",
        filedAt: "2025-08-01",
      }),
      fact({
        observationId: "q3-ytd",
        valueDecimal: "1.0",
        periodEnd: "2025-09-30",
        fiscalPeriod: "Q3",
        accessionNumber: "q3-accession",
        filedAt: "2025-11-01",
      }),
      fact({
        observationId: "fy",
        valueDecimal: "1.5",
        periodEnd: "2025-12-31",
        fiscalPeriod: "FY",
        filingForm: "10-K",
        accessionNumber: "fy-accession",
        filedAt: "2026-02-01",
      }),
    ];

    const result = normalizeFinancialFacts(cumulative);
    const derived = result.candidates.filter(
      (candidate) =>
        candidate.valueOrigin === "DERIVED" &&
        candidate.period.durationType === "QUARTERLY",
    );

    expect(derived.map((candidate) => [
      candidate.period.fiscalQuarter,
      candidate.valueDecimal,
      candidate.sources.length,
    ])).toEqual([
      [2, "0.4", 2],
      [3, "0.3", 2],
      [4, "0.5", 2],
    ]);
    expect(derived[0].sources.map((source) => source.operandRole))
      .toEqual(["MINUEND", "SUBTRAHEND"]);
    expect(derived[0].period.periodStart).toBe("2025-04-01");
  });

  it("reports missing cumulative periods without deriving a partial quarter", () => {
    const result = normalizeFinancialFacts([
      fact({ observationId: "q1" }),
      fact({
        observationId: "q3-ytd",
        valueDecimal: "300",
        periodEnd: "2025-09-30",
        fiscalPeriod: "Q3",
      }),
    ]);

    expect(result.candidates.some(
      (candidate) =>
        candidate.valueOrigin === "DERIVED" &&
        candidate.period.fiscalQuarter === 3,
    )).toBe(false);
    expect(result.issues.some(
      (item) => item.code === "MISSING_CUMULATIVE_PERIOD",
    )).toBe(true);
  });

  it("rejects units incompatible with the catalog value kind", () => {
    const result = normalizeFinancialFacts([
      fact({
        metricDefinitionId: "shares-definition",
        metricKey: "sharesOutstanding",
        expectedPeriodKind: "INSTANT",
        valueKind: "SHARE_COUNT",
        periodStart: null,
        unit: "USD",
      }),
    ]);

    expect(result.candidates).toHaveLength(0);
    expect(result.issues[0].code).toBe("INCOMPATIBLE_VALUE_UNIT");
  });

  it("prefers a reported standalone value to a derived value for the same quarter", () => {
    const result = normalizeFinancialFacts([
      fact({ observationId: "q1", valueDecimal: "100" }),
      fact({
        observationId: "q2-ytd",
        valueDecimal: "250",
        periodEnd: "2025-06-30",
        fiscalPeriod: "Q2",
        filedAt: "2025-08-01",
      }),
      fact({
        observationId: "q2-standalone",
        valueDecimal: "151",
        periodStart: "2025-04-01",
        periodEnd: "2025-06-30",
        fiscalPeriod: "Q2",
        filedAt: "2025-07-01",
      }),
    ]);
    const q2 = result.selections.find((selection) =>
      selection.candidate?.period.fiscalQuarter === 2,
    );

    expect(q2?.candidate?.valueOrigin).toBe("REPORTED");
    expect(q2?.candidate?.valueDecimal).toBe("151");
  });

  it("does not derive standalone EPS by subtracting cumulative EPS", () => {
    const result = normalizeFinancialFacts([
      fact({
        observationId: "eps-q1",
        metricDefinitionId: "eps-definition",
        metricKey: "eps",
        valueKind: "CURRENCY_PER_SHARE",
        valueDecimal: "1.25",
        unit: "USD/shares",
        dimensionsKey: '{"basis":"diluted"}',
      }),
      fact({
        observationId: "eps-q2-ytd",
        metricDefinitionId: "eps-definition",
        metricKey: "eps",
        valueKind: "CURRENCY_PER_SHARE",
        valueDecimal: "2.50",
        unit: "USD/shares",
        dimensionsKey: '{"basis":"diluted"}',
        periodEnd: "2025-06-30",
        fiscalPeriod: "Q2",
      }),
    ]);

    expect(result.candidates.some(
      (candidate) =>
        candidate.valueOrigin === "DERIVED" &&
        candidate.period.fiscalQuarter === 2,
    )).toBe(false);
    expect(result.issues.some(
      (item) => item.code === "NON_ADDITIVE_METRIC_CANNOT_DERIVE_QUARTER",
    )).toBe(true);
  });

  it("selects the latest amendment and retains older restatement revisions", () => {
    const original = fact({
      observationId: "original",
      valueDecimal: "100",
      accessionNumber: "original-accession",
      filedAt: "2025-05-01",
    });
    const amendment = fact({
      observationId: "amendment",
      valueDecimal: "110",
      accessionNumber: "amendment-accession",
      filingForm: "10-Q/A",
      filedAt: "2025-06-01",
    });
    const result = normalizeFinancialFacts([original, amendment]);

    expect(result.candidates).toHaveLength(2);
    expect(result.selections[0].candidate?.valueDecimal).toBe("110");
    expect(result.selections[0].candidate?.sources[0].observationVersionId)
      .toBe("amendment-version-1");
  });

  it("deterministically handles duplicates and reports equal-rank conflicts", () => {
    const first = fact({
      observationId: "duplicate-a",
      valueDecimal: "100",
    });
    const sameValue = fact({
      observationId: "duplicate-b",
      valueDecimal: "100",
    });
    const reversed = normalizeFinancialFacts([sameValue, first]);
    const ordered = normalizeFinancialFacts([first, sameValue]);

    expect(reversed.selections[0].candidate?.revisionKey)
      .toBe(ordered.selections[0].candidate?.revisionKey);

    const conflict = normalizeFinancialFacts([
      first,
      fact({ observationId: "conflict", valueDecimal: "101" }),
    ]);

    expect(conflict.selections[0].status).toBe("CONFLICT");
    expect(conflict.selections[0].candidate).toBeNull();
    expect(conflict.issues.some(
      (item) => item.code === "AMBIGUOUS_REPORTED_VALUE",
    )).toBe(true);
  });

  it("does not compare incompatible currencies or dimensions", () => {
    const currencyConflict = normalizeFinancialFacts([
      fact({ observationId: "usd", valueDecimal: "100", currency: "USD" }),
      fact({ observationId: "cad", valueDecimal: "100", currency: "CAD" }),
    ]);
    const unknownDimensions = normalizeFinancialFacts([
      fact({
        sourceDimensionsJson: '{"ProductAxis":"CloudMember"}',
      }),
    ]);

    expect(currencyConflict.selections[0].status).toBe("CONFLICT");
    expect(currencyConflict.issues[0].code)
      .toBe("INCOMPATIBLE_UNIT_OR_CURRENCY");
    expect(unknownDimensions.candidates).toHaveLength(0);
    expect(unknownDimensions.issues[0].code)
      .toBe("UNMAPPED_SOURCE_DIMENSIONS");
  });

  it("rejects facts incompatible with the metric catalog", () => {
    const result = normalizeFinancialFacts([
      fact({
        expectedPeriodKind: "INSTANT",
        periodStart: "2025-01-01",
      }),
      fact({
        observationId: "wrong-unit",
        canonicalUnit: "EUR",
        unit: "USD",
      }),
    ]);

    expect(result.candidates).toHaveLength(0);
    expect(result.issues.map((item) => item.code).sort()).toEqual([
      "INCOMPATIBLE_UNIT",
      "INCOMPATIBLE_PERIOD_KIND",
    ].sort());
  });

  it("keeps input order-independent revision identities and values", () => {
    const facts = [
      fact({ observationId: "a", valueDecimal: "10.10" }),
      fact({
        observationId: "b",
        valueDecimal: "20",
        periodEnd: "2025-06-30",
        fiscalPeriod: "Q2",
      }),
    ];
    const first = normalizeFinancialFacts(facts);
    const second = normalizeFinancialFacts([...facts].reverse());

    expect(first.candidates.map((candidate) => candidate.revisionKey).sort())
      .toEqual(second.candidates.map((candidate) => candidate.revisionKey).sort());
    expect(first.candidates.find((candidate) =>
      candidate.valueDecimal === "10.1",
    )).toBeDefined();
  });
});
