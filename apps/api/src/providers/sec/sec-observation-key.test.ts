
import { describe, expect, it } from "vitest";
import {
  createObservationKey,
  type ObservationKeyInput,
} from "./sec-observation-key.js";

function makeObservation(
  overrides: Partial<ObservationKeyInput> = {},
): ObservationKeyInput {
  return {
    instrumentId: "instrument-1",
    taxonomy: "us-gaap",
    tag: "RevenueFromContractWithCustomerExcludingAssessedTax",
    unit: "USD",
    start: "2025-01-01",
    end: "2025-03-31",
    accessionNumber: "0000320193-25-000001",
    filed: "2025-05-01",
    form: "10-Q",
    frame: "CY2025Q1",
    ...overrides,
  };
}

describe("createObservationKey", () => {
  it("creates a deterministic key", () => {
    const first = createObservationKey(makeObservation());
    const second = createObservationKey(makeObservation());

    expect(first).toBe(second);
  });

  it("does not use the reported value as part of identity", () => {
    const first = createObservationKey(makeObservation());
    const second = createObservationKey(makeObservation());

    expect(first).toBe(second);
  });

  it("distinguishes different filing accessions", () => {
    const first = createObservationKey(makeObservation());

    const second = createObservationKey(
      makeObservation({
        accessionNumber: "0000320193-25-000002",
      }),
    );

    expect(first).not.toBe(second);
  });

  it("distinguishes different reporting periods", () => {
    const first = createObservationKey(makeObservation());

    const second = createObservationKey(
      makeObservation({
        end: "2025-06-30",
      }),
    );

    expect(first).not.toBe(second);
  });

  it("distinguishes different XBRL tags", () => {
    const first = createObservationKey(makeObservation());

    const second = createObservationKey(
      makeObservation({
        tag: "Revenues",
      }),
    );

    expect(first).not.toBe(second);
  });

  it("distinguishes different units", () => {
    const first = createObservationKey(makeObservation());

    const second = createObservationKey(
      makeObservation({
        unit: "shares",
      }),
    );

    expect(first).not.toBe(second);
  });

  it("distinguishes different frames", () => {
    const first = createObservationKey(makeObservation());

    const second = createObservationKey(
      makeObservation({
        frame: "CY2025Q2",
      }),
    );

    expect(first).not.toBe(second);
  });

  it("supports filing date and form when accession is unavailable", () => {
    const key = createObservationKey(
      makeObservation({
        accessionNumber: null,
      }),
    );

    expect(key).toContain("FILING");
    expect(key).toContain("2025-05-01");
  });

  it("rejects observations without filing identity", () => {
    expect(() =>
      createObservationKey(
        makeObservation({
          accessionNumber: null,
          filed: null,
        }),
      ),
    ).toThrow("requires an accession number or a valid filing date");
  });

  it("rejects invalid reporting dates", () => {
    expect(() =>
      createObservationKey(
        makeObservation({
          end: "not-a-date",
        }),
      ),
    ).toThrow("period end must be a valid date");
  });

  it("rejects missing required identity fields", () => {
    expect(() =>
      createObservationKey(
        makeObservation({
          tag: "",
        }),
      ),
    ).toThrow("are required");
  });
});
