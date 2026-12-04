import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { ensureSecMetricCatalog } from "./financial-catalog.js";
import {
  normalizeFinancialFacts,
  type FinancialNormalizationIssue,
} from "./financial-normalizer.js";

const SELECTION_POLICY_VERSION = "financial-selection-v1";

export interface NormalizeIssuerFinancialsResult {
  issuerId: string;
  sourceVersionsRead: number;
  reportedAnnualMetrics: number;
  reportedQuarterlyMetrics: number;
  instantMetrics: number;
  derivedQuarterlyMetrics: number;
  currentMetricsInConflict: number;
  revisionsCreated: number;
  revisionsAlreadyExisted: number;
  selectionsChanged: number;
  selectionsUnchanged: number;
  issues: FinancialNormalizationIssue[];
}

function toDate(value: string | null): Date | null {
  if (!value) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

function identityKey(
  candidate: {
    issuerId: string;
    metricDefinitionId: string;
    dimensionsKey: string;
    period: { periodKey: string };
  },
): string {
  return JSON.stringify([
    candidate.issuerId,
    candidate.period.periodKey,
    candidate.metricDefinitionId,
    candidate.dimensionsKey,
  ]);
}

function countUniqueMetrics(
  candidates: Parameters<typeof identityKey>[0][],
): number {
  return new Set(candidates.map(identityKey)).size;
}

function mappingForObservation(
  observation: {
    taxonomy: string;
    tag: string;
    unit: string;
  },
  mappings: Array<{
    provider: string;
    sourceNamespace: string;
    sourceMetric: string;
    sourceUnit: string;
    dimensionsKey: string;
    dimensionMappingJson: string | null;
    providerPriority: number;
    mappingPriority: number;
    metricDefinition: {
      id: string;
      key: string;
      expectedPeriodKind: string;
      valueKind: string;
      canonicalUnit: string | null;
      signConvention: string | null;
    };
  }>,
) {
  return mappings
    .filter((mapping) =>
      mapping.provider === "SEC_EDGAR" &&
      mapping.sourceNamespace === observation.taxonomy &&
      mapping.sourceMetric === observation.tag &&
      (mapping.sourceUnit === "*" ||
        mapping.sourceUnit === observation.unit)
    )
    .sort((left, right) => {
      const exactUnitComparison =
        Number(right.sourceUnit === observation.unit) -
        Number(left.sourceUnit === observation.unit);
      if (exactUnitComparison !== 0) return exactUnitComparison;
      if (left.mappingPriority !== right.mappingPriority) {
        return left.mappingPriority - right.mappingPriority;
      }
      return left.sourceUnit.localeCompare(right.sourceUnit);
    })[0];
}

async function ensureIssuerExists(
  tx: Prisma.TransactionClient,
  issuerId: string,
): Promise<void> {
  const issuer = await tx.issuer.findUnique({
    where: { id: issuerId },
    select: { id: true },
  });

  if (!issuer) {
    throw new Error(`Issuer not found: ${issuerId}`);
  }
}

export async function normalizeIssuerFinancials(
  issuerId: string,
): Promise<NormalizeIssuerFinancialsResult> {
  const normalizedIssuerId = issuerId.trim();

  if (!normalizedIssuerId) {
    throw new Error("Issuer ID is required.");
  }

  return prisma.$transaction(async (tx) => {
    await ensureIssuerExists(tx, normalizedIssuerId);
    await ensureSecMetricCatalog(tx);

    const [versions, mappings] = await Promise.all([
      tx.financialObservationVersion.findMany({
        where: {
          observation: {
            issuerId: normalizedIssuerId,
          },
        },
        include: {
          observation: {
            select: {
              id: true,
              metric: true,
              taxonomy: true,
              tag: true,
              issuerId: true,
            },
          },
        },
        orderBy: [
          { retrievedAt: "asc" },
          { createdAt: "asc" },
        ],
      }),
      tx.financialMetricMapping.findMany({
        where: {
          provider: "SEC_EDGAR",
          isActive: true,
        },
        include: {
          metricDefinition: true,
        },
      }),
    ]);

    const issues: FinancialNormalizationIssue[] = [];
    const facts = [];

    for (const version of versions) {
      const observation = version.observation;
      const mapping = mappingForObservation(
        {
          taxonomy: observation.taxonomy,
          tag: observation.tag,
          unit: version.unit,
        },
        mappings,
      );

      if (!mapping) {
        issues.push({
          code: "UNMAPPED_SOURCE_METRIC",
          metricKey: observation.metric,
          periodKey: null,
          sourceObservationIds: [observation.id],
          details:
            `No active SEC mapping exists for ${observation.taxonomy}:${observation.tag} (${version.unit}).`,
        });
        continue;
      }

      facts.push({
        observationId: observation.id,
        observationVersionId: version.id,
        contentFingerprint: version.contentFingerprint,
        precisionStatus: version.precisionStatus,
        issuerId: normalizedIssuerId,
        provider: version.source,
        sourceNamespace: observation.taxonomy,
        sourceMetric: observation.tag,
        valueDecimal: version.valueDecimal,
        unit: version.unit,
        currency: version.currency,
        periodStart: version.periodStart?.toISOString().slice(0, 10) ?? null,
        periodEnd: version.periodEnd.toISOString().slice(0, 10),
        fiscalYear: version.fiscalYear,
        fiscalPeriod: version.fiscalPeriod,
        filingForm: version.filingForm,
        accessionNumber: version.accessionNumber,
        filedAt: version.filedAt?.toISOString().slice(0, 10) ?? null,
        retrievedAt: version.retrievedAt.toISOString(),
        sourceDimensionsJson: version.sourceDimensionsJson,
        metricDefinitionId: mapping.metricDefinition.id,
        metricKey: mapping.metricDefinition.key,
        expectedPeriodKind: mapping.metricDefinition.expectedPeriodKind,
        valueKind: mapping.metricDefinition.valueKind,
        canonicalUnit: mapping.metricDefinition.canonicalUnit,
        signConvention: mapping.metricDefinition.signConvention,
        dimensionsKey: mapping.dimensionsKey,
        dimensionMappingJson: mapping.dimensionMappingJson,
        providerPriority: mapping.providerPriority,
        mappingPriority: mapping.mappingPriority,
      });
    }

    const normalized = normalizeFinancialFacts(facts);
    issues.push(...normalized.issues);

    const revisionIds = new Map<string, string>();
    let revisionsCreated = 0;
    let revisionsAlreadyExisted = 0;

    for (const candidate of normalized.candidates) {
      const period = await tx.financialPeriod.upsert({
        where: {
          issuerId_periodKey: {
            issuerId: normalizedIssuerId,
            periodKey: candidate.period.periodKey,
          },
        },
        create: {
          issuerId: normalizedIssuerId,
          periodKey: candidate.period.periodKey,
          periodKind: candidate.period.periodKind,
          durationType: candidate.period.durationType,
          fiscalYear: candidate.period.fiscalYear,
          fiscalQuarter: candidate.period.fiscalQuarter,
          periodStart: toDate(candidate.period.periodStart),
          periodEnd: toDate(candidate.period.periodEnd),
          measurementDate: toDate(candidate.period.measurementDate),
        },
        update: {},
        select: { id: true },
      });
      const metric = await tx.normalizedFinancialMetric.upsert({
        where: {
          financialPeriodId_metricDefinitionId_dimensionsKey: {
            financialPeriodId: period.id,
            metricDefinitionId: candidate.metricDefinitionId,
            dimensionsKey: candidate.dimensionsKey,
          },
        },
        create: {
          financialPeriodId: period.id,
          metricDefinitionId: candidate.metricDefinitionId,
          dimensionsKey: candidate.dimensionsKey,
        },
        update: {},
        select: { id: true },
      });
      const existingRevision =
        await tx.normalizedFinancialMetricRevision.findUnique({
          where: { revisionKey: candidate.revisionKey },
          select: { id: true, normalizedMetricId: true },
        });

      let revisionId: string;

      if (existingRevision) {
        if (existingRevision.normalizedMetricId !== metric.id) {
          throw new Error("Revision key points to a different metric identity.");
        }

        revisionId = existingRevision.id;
        revisionsAlreadyExisted++;
      } else {
        const latestRevision =
          await tx.normalizedFinancialMetricRevision.findFirst({
            where: { normalizedMetricId: metric.id },
            orderBy: { revisionNumber: "desc" },
            select: { revisionNumber: true },
          });
        const revision =
          await tx.normalizedFinancialMetricRevision.create({
            data: {
              normalizedMetricId: metric.id,
              revisionNumber: (latestRevision?.revisionNumber ?? 0) + 1,
              revisionKey: candidate.revisionKey,
              valueDecimal: candidate.valueDecimal,
              unit: candidate.unit,
              currency: candidate.currency,
              valueOrigin: candidate.valueOrigin,
              derivationMethod: candidate.derivationMethod,
              algorithmVersion: candidate.algorithmVersion,
              derivationParameters: candidate.derivationParameters,
              sourceFingerprint: candidate.sourceFingerprint,
            },
            select: { id: true },
          });
        revisionId = revision.id;
        revisionsCreated++;
      }

      revisionIds.set(candidate.revisionKey, revisionId);

      for (const source of candidate.sources) {
        const existingSource = await tx.financialMetricSource.findUnique({
          where: {
            revisionId_observationVersionId_operandRole_operandOrder: {
              revisionId,
              observationVersionId: source.observationVersionId,
              operandRole: source.operandRole,
              operandOrder: source.operandOrder,
            },
          },
          select: { id: true },
        });

        if (!existingSource) {
          await tx.financialMetricSource.create({
            data: {
              revisionId,
              observationVersionId: source.observationVersionId,
              operandRole: source.operandRole,
              operandOrder: source.operandOrder,
            },
          });
        }
      }
    }

    let selectionsChanged = 0;
    let selectionsUnchanged = 0;

    for (const selection of normalized.selections) {
      const candidate = selection.candidate;
      if (!candidate) {
        const [issuer, periodKey, metricDefinitionId, dimensionsKey] =
          JSON.parse(selection.metricIdentity) as string[];
        const period = await tx.financialPeriod.findUnique({
          where: { issuerId_periodKey: { issuerId: issuer, periodKey } },
          select: { id: true },
        });

        if (!period) continue;

        const metric = await tx.normalizedFinancialMetric.findUnique({
          where: {
            financialPeriodId_metricDefinitionId_dimensionsKey: {
              financialPeriodId: period.id,
              metricDefinitionId,
              dimensionsKey,
            },
          },
          select: {
            id: true,
            currentRevisionId: true,
            selectionStatus: true,
            selectionPolicyVersion: true,
            selectionReason: true,
          },
        });

        if (!metric) continue;

        if (
          metric.currentRevisionId !== null ||
          metric.selectionStatus !== "CONFLICT"
        ) {
          await tx.normalizedFinancialMetric.update({
            where: { id: metric.id },
            data: {
              currentRevisionId: null,
              selectionStatus: "CONFLICT",
              selectionPolicyVersion: SELECTION_POLICY_VERSION,
              selectionReason: selection.reason,
              selectionUpdatedAt: new Date(),
            },
          });
          selectionsChanged++;
        } else {
          selectionsUnchanged++;
        }

        continue;
      }

      const period = await tx.financialPeriod.findUnique({
        where: {
          issuerId_periodKey: {
            issuerId: candidate.issuerId,
            periodKey: candidate.period.periodKey,
          },
        },
        select: { id: true },
      });

      if (!period) {
        throw new Error("Normalized period disappeared during persistence.");
      }

      const metric = await tx.normalizedFinancialMetric.findUnique({
        where: {
          financialPeriodId_metricDefinitionId_dimensionsKey: {
            financialPeriodId: period.id,
            metricDefinitionId: candidate.metricDefinitionId,
            dimensionsKey: candidate.dimensionsKey,
          },
        },
        select: {
          id: true,
          currentRevisionId: true,
          selectionStatus: true,
          selectionPolicyVersion: true,
          selectionReason: true,
        },
      });

      if (!metric) {
        throw new Error("Normalized metric disappeared during persistence.");
      }

      const revisionId = revisionIds.get(candidate.revisionKey);
      if (!revisionId) {
        throw new Error("Selected normalized revision was not persisted.");
      }

      const revisionOwner =
        await tx.normalizedFinancialMetricRevision.findUnique({
          where: { id: revisionId },
          select: { normalizedMetricId: true },
        });

      if (revisionOwner?.normalizedMetricId !== metric.id) {
        throw new Error(
          "Current revision must belong to its normalized metric.",
        );
      }

      const sameSelection =
        metric.currentRevisionId === revisionId &&
        metric.selectionStatus === "SELECTED" &&
        metric.selectionPolicyVersion === SELECTION_POLICY_VERSION &&
        metric.selectionReason === selection.reason;

      if (sameSelection) {
        selectionsUnchanged++;
      } else {
        await tx.normalizedFinancialMetric.update({
          where: { id: metric.id },
          data: {
            currentRevisionId: revisionId,
            selectionStatus: "SELECTED",
            selectionPolicyVersion: SELECTION_POLICY_VERSION,
            selectionReason: selection.reason,
            selectionUpdatedAt: new Date(),
          },
        });
        selectionsChanged++;
      }
    }

    return {
      issuerId: normalizedIssuerId,
      sourceVersionsRead: versions.length,
      reportedAnnualMetrics: countUniqueMetrics(normalized.candidates.filter(
        (candidate) =>
          candidate.valueOrigin === "REPORTED" &&
          candidate.period.durationType === "ANNUAL",
      )),
      reportedQuarterlyMetrics: countUniqueMetrics(normalized.candidates.filter(
        (candidate) =>
          candidate.valueOrigin === "REPORTED" &&
          candidate.period.durationType === "QUARTERLY",
      )),
      instantMetrics: countUniqueMetrics(normalized.candidates.filter(
        (candidate) => candidate.period.periodKind === "INSTANT",
      )),
      derivedQuarterlyMetrics: countUniqueMetrics(normalized.candidates.filter(
        (candidate) =>
          candidate.valueOrigin === "DERIVED" &&
          candidate.period.durationType === "QUARTERLY",
      )),
      currentMetricsInConflict: normalized.selections.filter(
        (selection) => selection.status === "CONFLICT",
      ).length,
      revisionsCreated,
      revisionsAlreadyExisted,
      selectionsChanged,
      selectionsUnchanged,
      issues,
    };
  });
}
