import { describe, expect, it } from "vitest";
import { parseSecJson } from "./sec-client.js";

describe("parseSecJson", () => {
  it("preserves exact SEC fact decimal tokens without rounding", () => {
    const result = parseSecJson<{
      facts: Array<{ val: string; fy: number }>;
    }>(
      '{"facts":[{"val":9123372036854000123.07,"fy":2025}]}',
    );

    expect(result.facts[0].val).toBe("9123372036854000123.07");
    expect(result.facts[0].fy).toBe(2025);
  });
});
