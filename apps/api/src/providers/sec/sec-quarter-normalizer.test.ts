
import { describe, expect, it } from "vitest";
import {
  normalizeSecQuarters,
} from "./sec-quarter-normalizer.js";
import type { SecFactObservation } from "./sec-facts-service.js";

function observation(
  overrides: Partial<SecFactObservation> = {}
): SecFactObservation {
  return {
    metric: "revenue",
    taxonomy: "us-gaap",
    tag: "RevenueFromContractWithCustomerExcludingAssessedTax",
    value: overrides.value ?? 100,
    valueDecimal: String(overrides.value ?? 100),
    unit: "USD",
    sourceDimensionsJson: null,
    start: "2025-01-01",
    end: "2025-03-31",
    fiscalYear: 2025,
    fiscalPeriod: "Q1",
    form: "10-Q",
    filed: "2025-05-01",
    accessionNumber: "0000000000-25-000001",
    ...overrides,
  };
}

describe("normalizeSecQuarters", () => {

  it("does not subtract standalone quarterly observations", () => {
    const observations = [
        observation({
        value: 100,
        start: "2025-01-01",
        end: "2025-03-31",
        fiscalPeriod: "Q1",
        }),
        observation({
        value: 150,
        start: "2025-04-01",
        end: "2025-06-30",
        fiscalPeriod: "Q2",
        }),
        observation({
        value: 170,
        start: "2025-07-01",
        end: "2025-09-30",
        fiscalPeriod: "Q3",
        }),
    ];

    const result = normalizeSecQuarters(observations);

    expect(result.derivedObservations).toHaveLength(0);
   });

  it("derives Q2, Q3, and Q4 from cumulative observations", () => {
    const observations = [
      observation({
        value: 100,
        end: "2025-03-31",
        fiscalPeriod: "Q1",
      }),
      observation({
        value: 250,
        end: "2025-06-30",
        fiscalPeriod: "Q2",
        filed: "2025-08-01",
      }),
      observation({
        value: 420,
        end: "2025-09-30",
        fiscalPeriod: "Q3",
        filed: "2025-11-01",
      }),
      observation({
        value: 600,
        end: "2025-12-31",
        fiscalPeriod: "FY",
        form: "10-K",
        filed: "2026-02-15",
      }),
    ];

    const result = normalizeSecQuarters(observations);

    expect(result.reportedObservations).toEqual(observations);

    expect(
      result.derivedObservations.map((item) => ({
        quarter: item.fiscalPeriod,
        value: item.value,
      }))
    ).toEqual([
      { quarter: "Q2", value: 150 },
      { quarter: "Q3", value: 170 },
      { quarter: "Q4", value: 180 },
    ]);

    expect(result.derivedObservations[0].start).toBe("2025-04-01");
    expect(result.derivedObservations[1].start).toBe("2025-07-01");
    expect(result.derivedObservations[2].start).toBe("2025-10-01");
  });

  it("does not derive a quarter when an intermediate period is missing", () => {
    const observations = [
      observation({
        value: 100,
        end: "2025-03-31",
        fiscalPeriod: "Q1",
      }),
      observation({
        value: 420,
        end: "2025-09-30",
        fiscalPeriod: "Q3",
      }),
    ];

    const result = normalizeSecQuarters(observations);

    expect(result.derivedObservations).toHaveLength(0);
  });

  it("does not mix different units", () => {
    const observations = [
      observation({
        value: 100,
        end: "2025-03-31",
        fiscalPeriod: "Q1",
        unit: "USD",
      }),
      observation({
        value: 250,
        end: "2025-06-30",
        fiscalPeriod: "Q2",
        unit: "CAD",
      }),
    ];

    const result = normalizeSecQuarters(observations);

    expect(result.derivedObservations).toHaveLength(0);
  });

  it("does not mix different XBRL tags", () => {
    const observations = [
      observation({
        value: 100,
        end: "2025-03-31",
        fiscalPeriod: "Q1",
        tag: "RevenueFromContractWithCustomerExcludingAssessedTax",
      }),
      observation({
        value: 250,
        end: "2025-06-30",
        fiscalPeriod: "Q2",
        tag: "SalesRevenueNet",
      }),
    ];

    const result = normalizeSecQuarters(observations);

    expect(result.derivedObservations).toHaveLength(0);
  });

  it("uses the latest filing for duplicate cumulative periods", () => {
    const observations = [
      observation({
        value: 100,
        end: "2025-03-31",
        fiscalPeriod: "Q1",
        filed: "2025-05-01",
      }),
      observation({
        value: 110,
        end: "2025-03-31",
        fiscalPeriod: "Q1",
        filed: "2025-06-01",
        accessionNumber: "0000000000-25-000002",
      }),
      observation({
        value: 250,
        end: "2025-06-30",
        fiscalPeriod: "Q2",
        filed: "2025-08-01",
      }),
    ];

    const result = normalizeSecQuarters(observations);

    expect(result.derivedObservations).toHaveLength(1);
    expect(result.derivedObservations[0].value).toBe(140);
  });

  it("does not modify or discard reported observations", () => {
    const observations = [
      observation({
        value: 100,
        end: "2025-03-31",
        fiscalPeriod: "Q1",
      }),
      observation({
        value: 250,
        end: "2025-06-30",
        fiscalPeriod: "Q2",
      }),
    ];

    const original = structuredClone(observations);
    const result = normalizeSecQuarters(observations);

    expect(result.reportedObservations).toEqual(original);
    expect(observations).toEqual(original);
  });

  it("returns its data limitations", () => {
    const result = normalizeSecQuarters([]);

    expect(result.limitations.length).toBeGreaterThan(0);
  });
});
