import { describe, expect, it } from "vitest";
import { canonicalizeDimensions } from "./financial-dimensions.js";

describe("canonicalizeDimensions", () => {
  it("normalizes key ordering, casing, and whitespace", () => {
    expect(
      canonicalizeDimensions({
        Scope: " Consolidated ",
        basis: "DILUTED",
      }),
    ).toBe('{"basis":"diluted","scope":"consolidated"}');
  });

  it("uses one canonical representation for empty dimensions", () => {
    expect(canonicalizeDimensions()).toBe("{}");
    expect(canonicalizeDimensions("{}")).toBe("{}");
  });

  it("rejects non-object and normalized duplicate dimensions", () => {
    expect(() => canonicalizeDimensions("[]")).toThrow(
      "must be a JSON object",
    );
    expect(() =>
      canonicalizeDimensions({ Scope: "segment", scope: "consolidated" }),
    ).toThrow("duplicate keys");
  });
});
