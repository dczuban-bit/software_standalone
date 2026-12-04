import { describe, it, expect } from "vitest";
import { calculateCategoryScore } from "./scoring.js";

describe("SPDE scoring engine", () => {
  it("calculates a fully covered category", () => {
    const result = calculateCategoryScore(
      [
        { key: "A", weight: 50, score: 80 },
        { key: "B", weight: 50, score: 60 },
      ],
      "VERY_HIGH",
    );

    expect(result.rawScore).toBe(70);
    expect(result.adjustedScore).toBe(70);
    expect(result.coveragePercentage).toBe(100);
  });

  it("redistributes missing criterion weights", () => {
    const result = calculateCategoryScore(
      [
        { key: "A", weight: 33.33, score: 80 },
        { key: "B", weight: 33.33, score: 60 },
        { key: "C", weight: 33.34, score: null },
      ],
      "VERY_HIGH",
    );

    expect(result.rawScore).toBe(70);
    expect(result.coveragePercentage).toBe(66.66);
    expect(result.criteria).toHaveLength(2);
    expect(result.criteria[0].redistributedWeight).toBe(50);
    expect(result.criteria[1].redistributedWeight).toBe(50);
  });

  it("excludes unreliable data", () => {
    const result = calculateCategoryScore(
      [
        { key: "A", weight: 50, score: 80 },
        { key: "B", weight: 50, score: 95, reliable: false },
      ],
      "HIGH",
    );

    expect(result.rawScore).toBe(80);
    expect(result.coveragePercentage).toBe(50);
    expect(result.adjustedScore).toBe(77);
    expect(result.missingCriteria).toContain("B");
  });

  it("shrinks uncertain scores toward 50", () => {
    const result = calculateCategoryScore(
      [{ key: "A", weight: 100, score: 90 }],
      "MODERATE",
    );

    expect(result.rawScore).toBe(90);
    expect(result.adjustedScore).toBe(80);
  });

  it("returns unavailable when no criteria are scorable", () => {
    const result = calculateCategoryScore(
      [
        { key: "A", weight: 50, score: null },
        { key: "B", weight: 50, score: null },
      ],
      "HIGH",
    );

    expect(result.available).toBe(false);
    expect(result.rawScore).toBeNull();
    expect(result.adjustedScore).toBeNull();
    expect(result.coveragePercentage).toBe(0);
  });

  it("rejects scores outside the 0-100 range", () => {
    expect(() =>
      calculateCategoryScore([{ key: "A", weight: 100, score: 120 }], "HIGH"),
    ).toThrow();
  });
});
