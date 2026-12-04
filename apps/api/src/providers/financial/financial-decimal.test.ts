import { describe, expect, it } from "vitest";
import {
  canonicalizeDecimal,
  decimalToNumber,
  subtractDecimals,
} from "./financial-decimal.js";

describe("financial decimal helpers", () => {
  it("canonicalizes decimal and exponent forms without losing digits", () => {
    expect(canonicalizeDecimal("2.3700")).toBe("2.37");
    expect(canonicalizeDecimal("9.123456789123456789e+18")).toBe(
      "9123456789123456789",
    );
    expect(canonicalizeDecimal("-0.000e2")).toBe("0");
  });

  it("subtracts exact decimal strings beyond JavaScript number precision", () => {
    expect(
      subtractDecimals(
        "9123372036854000123.07",
        "9123372036854000000.02",
      ),
    ).toBe("123.05");
  });

  it("retains small fractional differences", () => {
    expect(subtractDecimals("0.3", "0.1")).toBe("0.2");
  });

  it("rejects malformed, non-finite, and out-of-range values", () => {
    expect(() => canonicalizeDecimal("NaN")).toThrow(
      "Invalid financial decimal",
    );
    expect(() => canonicalizeDecimal(Number.POSITIVE_INFINITY)).toThrow(
      "must be finite",
    );
    expect(() => canonicalizeDecimal("1e1001")).toThrow(
      "exponent is out of range",
    );
  });

  it("converts to Number only for compatibility representations", () => {
    expect(decimalToNumber("12.50")).toBe(12.5);
  });
});
