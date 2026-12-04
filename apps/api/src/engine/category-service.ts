import { prisma } from "../lib/prisma.js";
import { calculateCategoryScore, type ConfidenceLevel } from "./scoring.js";

export interface CriterionEvidence {
  score: number | null;
  reliable?: boolean;
  applicable?: boolean;
  evidence?: string;
  source?: string;
  sourceDate?: Date;
  exclusionReason?: string;
}

export interface CategoryAssessmentInput {
  assessmentId: string;
  category: string;
  confidenceLevel: ConfidenceLevel;
  evidence: Record<string, CriterionEvidence>;
}

export async function assessCategory(input: CategoryAssessmentInput) {
  const definitions = await prisma.criterionDefinition.findMany({
    where: {
      category: input.category,
      isActive: true,
    },
    orderBy: { sortOrder: "asc" },
  });

  if (definitions.length === 0) {
    throw new Error(`No active criteria found for category: ${input.category}`);
  }

  const criteria = definitions.map((definition) => {
    const evidence = input.evidence[definition.key];

    return {
      key: definition.key,
      weight: definition.weight,
      score: evidence?.score ?? null,
      reliable: evidence?.reliable ?? true,
      applicable: evidence?.applicable ?? true,
    };
  });

  const result = calculateCategoryScore(criteria, input.confidenceLevel);

  const redistributedWeights = new Map(
    result.criteria.map((item) => [item.key, item.redistributedWeight]),
  );

  const missingReasons = definitions
    .filter((definition) => {
      const evidence = input.evidence[definition.key];
      return (
        evidence?.applicable !== false &&
        (evidence?.score == null || evidence?.reliable === false)
      );
    })
    .map((definition) => ({
      key: definition.key,
      reason:
        input.evidence[definition.key]?.exclusionReason ??
        "Missing or unreliable data",
    }));

  return prisma.$transaction(async (tx) => {
    const saved = await tx.categoryAssessment.upsert({
      where: {
        assessmentId_category: {
          assessmentId: input.assessmentId,
          category: input.category,
        },
      },
      update: {
        rawScore: result.rawScore,
        adjustedScore: result.adjustedScore,
        coveragePercentage: result.coveragePercentage,
        confidenceLevel: result.confidenceLevel,
        confidenceFactor: result.confidenceFactor,
        intendedWeight: result.intendedWeight,
        assessedWeight: result.assessedWeight,
        missingDataSummary: JSON.stringify(result.missingCriteria),
        limitations: JSON.stringify(missingReasons),
      },
      create: {
        assessmentId: input.assessmentId,
        category: input.category,
        rawScore: result.rawScore,
        adjustedScore: result.adjustedScore,
        coveragePercentage: result.coveragePercentage,
        confidenceLevel: result.confidenceLevel,
        confidenceFactor: result.confidenceFactor,
        intendedWeight: result.intendedWeight,
        assessedWeight: result.assessedWeight,
        missingDataSummary: JSON.stringify(result.missingCriteria),
        limitations: JSON.stringify(missingReasons),
      },
    });

    await tx.criterionResult.deleteMany({
      where: { categoryAssessmentId: saved.id },
    });

    for (const definition of definitions) {
      const evidence = input.evidence[definition.key];
      const applicable = evidence?.applicable !== false;
      const reliable = evidence?.reliable !== false;
      const score = evidence?.score ?? null;
      const scorable = applicable && reliable && score !== null;

      await tx.criterionResult.create({
        data: {
          categoryAssessmentId: saved.id,
          criterionDefinitionId: definition.id,
          rawScore: scorable ? score : null,
          appliedWeight: scorable
            ? (redistributedWeights.get(definition.key) ?? null)
            : null,
          status: !applicable
            ? "UNAVAILABLE"
            : scorable
              ? "SCORED"
              : "EXCLUDED",
          evidence: evidence?.evidence,
          source: evidence?.source,
          sourceDate: evidence?.sourceDate,
          exclusionReason: scorable
            ? null
            : (evidence?.exclusionReason ??
              (!applicable ? "Not applicable" : "Missing or unreliable data")),
        },
      });
    }

    return {
      category: input.category,
      assessmentId: input.assessmentId,
      ...result,
      savedId: saved.id,
    };
  });
}
