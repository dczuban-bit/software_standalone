
import { describe, expect, it } from "vitest";
import { inspectInstrumentCurrency } from "./currency-review.js";

function makeInstrument(
  overrides: Partial<{
    id: string;
    symbol: string;
    name: string;
    exchange: string | null;
    currency: string | null;
    isCdr: boolean;
  }> = {},
) {
  return {
    id: "test-id",
    symbol: "TEST",
    name: "Test Instrument",
    exchange: "TSX",
    currency: "CAD",
    isCdr: false,
    ...overrides,
  };
}

describe("inspectInstrumentCurrency", () => {
  it("accepts a normal TSX CAD instrument", () => {
    expect(inspectInstrumentCurrency(makeInstrument())).toEqual([]);
  });

  it("accepts a NYSE USD instrument", () => {
    expect(
      inspectInstrumentCurrency(
        makeInstrument({ exchange: "NYSE", currency: "USD" }),
      ),
    ).toEqual([]);
  });

  it("accepts a NASDAQ USD instrument", () => {
    expect(
      inspectInstrumentCurrency(
        makeInstrument({ exchange: "NASDAQ", currency: "USD" }),
      ),
    ).toEqual([]);
  });

  it("flags missing currency", () => {
    expect(
      inspectInstrumentCurrency(makeInstrument({ currency: null }))[0]?.code,
    ).toBe("MISSING_CURRENCY");
  });

  it("flags empty currency", () => {
    expect(
      inspectInstrumentCurrency(makeInstrument({ currency: " " }))[0]?.code,
    ).toBe("MISSING_CURRENCY");
  });

  it("flags invalid currency codes", () => {
    expect(
      inspectInstrumentCurrency(makeInstrument({ currency: "US" }))[0]?.code,
    ).toBe("INVALID_CURRENCY");
  });

  it("flags a CDR that is not CAD", () => {
    expect(
      inspectInstrumentCurrency(
        makeInstrument({ isCdr: true, currency: "USD" }),
      )[0]?.code,
    ).toBe("CDR_NOT_CAD");
  });

  it("flags a NYSE instrument using CAD", () => {
    expect(
      inspectInstrumentCurrency(
        makeInstrument({ exchange: "NYSE", currency: "CAD" }),
      )[0]?.code,
    ).toBe("US_EXCHANGE_NOT_USD");
  });

  it("flags a NASDAQ instrument using CAD", () => {
    expect(
      inspectInstrumentCurrency(
        makeInstrument({ exchange: "NASDAQ", currency: "CAD" }),
      )[0]?.code,
    ).toBe("US_EXCHANGE_NOT_USD");
  });

  it("flags a TSX .U instrument not using USD", () => {
    expect(
      inspectInstrumentCurrency(
        makeInstrument({ symbol: "TEST.U", currency: "CAD" }),
      )[0]?.code,
    ).toBe("TSX_U_NOT_USD");
  });

  it("flags TSX USD as manual review rather than an error", () => {
    const issues = inspectInstrumentCurrency(
      makeInstrument({ currency: "USD" }),
    );

    expect(issues[0]?.code).toBe("TSX_USD_REVIEW");
    expect(issues[0]?.severity).toBe("REVIEW");
  });

  it("normalizes exchange and currency casing", () => {
    expect(
      inspectInstrumentCurrency(
        makeInstrument({ exchange: "nasdaq", currency: "usd" }),
      ),
    ).toEqual([]);
  });

  it("does not flag an ordinary CAD CDR", () => {
    expect(
      inspectInstrumentCurrency(
        makeInstrument({ isCdr: true, currency: "CAD" }),
      ),
    ).toEqual([]);
  });
});
