import { prisma } from "../lib/prisma.js";
import { assessCategory } from "./category-service.js";
import type { CategoryAssessmentInput } from "./category-service.js";
import type { ConfidenceLevel } from "./scoring.js";

export const SPDE_CATEGORIES = [
  "Fundamental & Quantitative",
  "Market & Technical",
  "Qualitative",
  "News & Developments",
  "Forecast & Expectations",
] as const;

export type SpdeCategory = (typeof SPDE_CATEGORIES)[number];

export interface AssessmentInput {
  instrumentId: string;
  basketVersionId: string;
  methodologyVersion: string;
  confidenceLevels: Record<SpdeCategory, ConfidenceLevel>;
  evidence: Record<SpdeCategory, CategoryAssessmentInput["evidence"]>;
}

export type GuardrailStatus = "PASS" | "FAIL" | "INSUFFICIENT_DATA";

export type SellReviewStatus =
  | "TRIGGERED"
  | "NOT_TRIGGERED"
  | "INSUFFICIENT_DATA";

export function evaluateGuardrails(
  scores: Record<SpdeCategory, number | null>,
) {
  const required = [
    scores["Fundamental & Quantitative"],
    scores["Qualitative"],
    scores["Forecast & Expectations"],
  ];

  const buyThresholds = [
    { score: required[0], minimum: 60 },
    { score: required[1], minimum: 50 },
    { score: required[2], minimum: 50 },
  ];

  const buyFails = buyThresholds.some(
    (item) => item.score !== null && item.score < item.minimum,
  );

  const buyMissing = buyThresholds.some((item) => item.score === null);

  const buyStatus: GuardrailStatus = buyFails
    ? "FAIL"
    : buyMissing
      ? "INSUFFICIENT_DATA"
      : "PASS";

  const sellTriggered = required.some((score) => score !== null && score < 40);

  const sellMissing = required.some((score) => score === null);

  const sellReview: SellReviewStatus = sellTriggered
    ? "TRIGGERED"
    : sellMissing
      ? "INSUFFICIENT_DATA"
      : "NOT_TRIGGERED";

  return {
    buyGuardrail: buyStatus,
    sellReview,
    explanation:
      "Guardrails use confidence-adjusted category scores. They flag eligibility or review needs only; they never generate automatic BUY or SELL decisions.",
  };
}

export async function runAssessment(input: AssessmentInput) {
  // Confirm the instrument is active and authorized.
  const instrument = await prisma.instrument.findFirst({
    where: {
      id: input.instrumentId,
      isActive: true,
      memberships: {
        some: {
          basketVersionId: input.basketVersionId,
          isAuthorized: true,
          basketVersion: {
            status: "ACTIVE",
          },
        },
      },
    },
  });

  if (!instrument) {
    throw new Error(
      "Instrument is not active or is not authorized in the selected active basket version.",
    );
  }

  // Create a draft first. Failed assessments remain auditable.
  const assessment = await prisma.assessment.create({
    data: {
      instrumentId: input.instrumentId,
      methodologyVersion: input.methodologyVersion,
      status: "DRAFT",
    },
  });

  try {
    const results = [];

    for (const category of SPDE_CATEGORIES) {
      const result = await assessCategory({
        assessmentId: assessment.id,
        category,
        confidenceLevel: input.confidenceLevels[category],
        evidence: input.evidence[category],
      });

      results.push(result);
    }

    // Use adjusted scores for decision guardrails.
    const scores = Object.fromEntries(
      results.map((result) => [result.category, result.adjustedScore]),
    ) as Record<SpdeCategory, number | null>;

    const guardrails = evaluateGuardrails(scores);

    await prisma.assessment.update({
      where: { id: assessment.id },
      data: { status: "COMPLETED" },
    });

    return {
      assessmentId: assessment.id,
      instrument: {
        id: instrument.id,
        symbol: instrument.symbol,
        name: instrument.name,
        instrumentType: instrument.instrumentType,
      },
      methodologyVersion: input.methodologyVersion,
      assessmentDate: assessment.assessmentDate,
      status: "COMPLETED",
      categoryScores: results,
      guardrails,
      decision: null,
    };
  } catch (error) {
    // Keep the draft so an incomplete assessment is not
    // mistaken for a completed assessment.
    throw error;
  }
}
