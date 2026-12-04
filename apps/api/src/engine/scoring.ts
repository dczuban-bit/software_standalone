export type ConfidenceLevel = "VERY_HIGH" | "HIGH" | "MODERATE" | "LOW";

export interface CriterionInput {
  key: string;
  weight: number;
  score: number | null;
  applicable?: boolean;
  reliable?: boolean;
}

export interface CriterionOutput {
  key: string;
  originalWeight: number;
  redistributedWeight: number;
  score: number;
}

export interface CategoryScore {
  available: boolean;
  rawScore: number | null;
  adjustedScore: number | null;
  coveragePercentage: number;
  confidenceLevel: ConfidenceLevel | null;
  confidenceFactor: number | null;
  intendedWeight: number;
  assessedWeight: number;
  criteria: CriterionOutput[];
  missingCriteria: string[];
}

const CONFIDENCE_FACTORS: Record<ConfidenceLevel, number> = {
  VERY_HIGH: 1.0,
  HIGH: 0.9,
  MODERATE: 0.75,
  LOW: 0.6,
};

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateCategoryScore(
  inputs: CriterionInput[],
  confidenceLevel: ConfidenceLevel,
): CategoryScore {
  if (inputs.length === 0) {
    throw new Error("At least one criterion must be supplied.");
  }

  const keys = new Set<string>();

  for (const item of inputs) {
    if (keys.has(item.key)) {
      throw new Error(`Duplicate criterion: ${item.key}`);
    }
    keys.add(item.key);

    if (!Number.isFinite(item.weight) || item.weight <= 0) {
      throw new Error(`Invalid weight for ${item.key}.`);
    }

    if (
      item.score !== null &&
      (!Number.isFinite(item.score) || item.score < 0 || item.score > 100)
    ) {
      throw new Error(`Score for ${item.key} must be between 0 and 100.`);
    }
  }

  const factor = CONFIDENCE_FACTORS[confidenceLevel];

  if (factor === undefined) {
    throw new Error("Invalid confidence level.");
  }

  const applicable = inputs.filter((item) => item.applicable !== false);

  const intendedWeight = applicable.reduce(
    (total, item) => total + item.weight,
    0,
  );

  const scorable = applicable.filter(
    (item) => item.reliable !== false && item.score !== null,
  );

  const assessedWeight = scorable.reduce(
    (total, item) => total + item.weight,
    0,
  );

  const missingCriteria = applicable
    .filter((item) => item.reliable === false || item.score === null)
    .map((item) => item.key);

  if (scorable.length === 0 || assessedWeight === 0) {
    return {
      available: false,
      rawScore: null,
      adjustedScore: null,
      coveragePercentage: 0,
      confidenceLevel: null,
      confidenceFactor: null,
      intendedWeight: round(intendedWeight),
      assessedWeight: 0,
      criteria: [],
      missingCriteria,
    };
  }

  // Redistribute missing weights proportionally among
  // the remaining scorable criteria.
  const criteria: CriterionOutput[] = scorable.map((item) => ({
    key: item.key,
    originalWeight: item.weight,
    redistributedWeight: round((item.weight / assessedWeight) * 100, 4),
    score: item.score as number,
  }));

  const rawScore =
    scorable.reduce((total, item) => total + item.score! * item.weight, 0) /
    assessedWeight;

  const adjustedScore = 50 + (rawScore - 50) * factor;

  const coveragePercentage =
    intendedWeight > 0 ? (assessedWeight / intendedWeight) * 100 : 0;

  return {
    available: true,
    rawScore: round(rawScore),
    adjustedScore: round(adjustedScore),
    coveragePercentage: round(coveragePercentage),
    confidenceLevel,
    confidenceFactor: factor,
    intendedWeight: round(intendedWeight),
    assessedWeight: round(assessedWeight),
    criteria,
    missingCriteria,
  };
}
