
import { describe, expect, it } from "vitest";
import {
  resolveCurrency,
  type InstrumentImportRow,
} from "./instrument-import.js";

function makeRow(
  overrides: Partial<InstrumentImportRow> = {},
): InstrumentImportRow {
  return {
    symbol: "TEST",
    name: "Test Instrument",
    instrumentType: "STOCK",
    basketType: "STOCK",
    ...overrides,
  };
}

describe("resolveCurrency", () => {
  it("uses explicitly supplied CAD currency", () => {
    expect(
      resolveCurrency(makeRow({ currency: "CAD", exchange: "TSX" })),
    ).toBe("CAD");
  });

  it("uses explicitly supplied USD currency", () => {
    expect(
      resolveCurrency(makeRow({ currency: "USD", exchange: "TSX" })),
    ).toBe("USD");
  });

  it("normalizes lowercase explicit currency", () => {
    expect(
      resolveCurrency(makeRow({ currency: "usd", exchange: "TSX" })),
    ).toBe("USD");
  });

  it("defaults NYSE instruments to USD", () => {
    expect(
      resolveCurrency(makeRow({ exchange: "NYSE" })),
    ).toBe("USD");
  });

  it("defaults NASDAQ instruments to USD", () => {
    expect(
      resolveCurrency(makeRow({ exchange: "NASDAQ" })),
    ).toBe("USD");
  });

  it("defaults ordinary TSX instruments to CAD", () => {
    expect(
      resolveCurrency(makeRow({ exchange: "TSX" })),
    ).toBe("CAD");
  });

  it("defaults TSX .U instruments to USD", () => {
    expect(
      resolveCurrency(makeRow({
        symbol: "TEST.U",
        exchange: "TSX",
      })),
    ).toBe("USD");
  });

  it("always uses CAD for CDRs", () => {
    expect(
      resolveCurrency(makeRow({
        exchange: "TSX",
        isCdr: true,
      })),
    ).toBe("CAD");
  });

  it("rejects a CDR explicitly marked USD", () => {
    expect(() =>
      resolveCurrency(makeRow({
        exchange: "TSX",
        isCdr: true,
        currency: "USD",
      })),
    ).toThrow(/CDR instruments must use CAD/);
  });

  it("rejects unknown exchanges without explicit currency", () => {
    expect(() =>
      resolveCurrency(makeRow({ exchange: "UNKNOWN" })),
    ).toThrow(/currency could not be determined/);
  });

  it("rejects missing exchange and currency", () => {
    expect(() =>
      resolveCurrency(makeRow()),
    ).toThrow(/currency could not be determined/);
  });

  it("rejects invalid currency codes", () => {
    expect(() =>
      resolveCurrency(makeRow({
        exchange: "TSX",
        currency: "US",
      })),
    ).toThrow(/invalid currency/);
  });
});
