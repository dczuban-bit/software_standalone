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
  selectionsWithdrawn: number;
  reconciliationStatus: "AUTHORITATIVE" | "SKIPPED_INCOMPLETE";
  issues: FinancialNormalizationIssue[];
}

export interface NormalizeIssuerFinancialsOptions {
  provider: string;
  completeness: "AUTHORITATIVE" | "INCOMPLETE";
  observationIds: string[];
  coverageStartDate: string;
}

function toDate(value: string | null): Date | null {
  if (!value) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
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

function observationLineageKey(observation: {
  source: string;
  taxonomy: string;
  tag: string;
  unit: string;
  accessionNumber: string | null;
  filedAt: Date | null;
  filingForm: string | null;
}): string | null {
  if (!observation.accessionNumber) return null;

  return JSON.stringify([
    observation.source,
    observation.taxonomy,
    observation.tag,
    observation.unit,
    observation.accessionNumber,
    observation.filedAt?.toISOString() ?? null,
    observation.filingForm,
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
  options?: NormalizeIssuerFinancialsOptions,
): Promise<NormalizeIssuerFinancialsResult> {
  const normalizedIssuerId = issuerId.trim();

  if (!normalizedIssuerId) {
    throw new Error("Issuer ID is required.");
  }

  const isAuthoritative = options?.completeness === "AUTHORITATIVE";
  const snapshotProvider = options?.provider ?? "";
  const coverageStartDate = isAuthoritative
    ? toDate(options?.coverageStartDate ?? null)
    : null;

  if (
    isAuthoritative &&
    (!snapshotProvider ||
      !coverageStartDate ||
      !isValidDate(options?.coverageStartDate ?? ""))
  ) {
    throw new Error(
      "Authoritative normalization requires a valid coverage start date.",
    );
  }

  const snapshotObservationIds = new Set(options?.observationIds ?? []);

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

    const previousSelections = isAuthoritative
      ? await tx.normalizedFinancialMetric.findMany({
        where: {
          currentRevisionId: { not: null },
          period: {
            is: {
              issuerId: normalizedIssuerId,
              OR: [
                { periodEnd: { gte: coverageStartDate! } },
                { measurementDate: { gte: coverageStartDate! } },
              ],
            },
          },
        },
        include: {
          period: true,
          definition: true,
          currentRevision: {
            include: {
              sources: {
                include: {
                  observationVersion: {
                    include: { observation: true },
                  },
                },
              },
            },
          },
        },
      })
      : [];

    const issues: FinancialNormalizationIssue[] = [];
    const facts = [];

    for (const version of versions) {
      const observation = version.observation;
      if (
        isAuthoritative &&
        !snapshotObservationIds.has(observation.id)
      ) {
        continue;
      }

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
    let selectionsWithdrawn = 0;
    const evaluatedIdentities = new Set(
      normalized.selections.map((selection) => selection.metricIdentity),
    );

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

    if (isAuthoritative) {
      const currentLineages = new Map<string, Set<string>>();

      for (const version of versions) {
        const observation = version.observation;
        if (!snapshotObservationIds.has(observation.id)) continue;

        const lineageKey = observationLineageKey({
          source: version.source,
          taxonomy: observation.taxonomy,
          tag: observation.tag,
          unit: version.unit,
          accessionNumber: version.accessionNumber,
          filedAt: version.filedAt,
          filingForm: version.filingForm,
        });
        if (!lineageKey) continue;

        const observationIds = currentLineages.get(lineageKey) ??
          new Set<string>();
        observationIds.add(observation.id);
        currentLineages.set(lineageKey, observationIds);
      }

      for (const previous of previousSelections) {
        const metricIdentity = identityKey({
          issuerId: normalizedIssuerId,
          metricDefinitionId: previous.metricDefinitionId,
          dimensionsKey: previous.dimensionsKey,
          period: { periodKey: previous.period.periodKey },
        });
        if (evaluatedIdentities.has(metricIdentity)) continue;

        const sources = previous.currentRevision?.sources ?? [];
        const providerSources = sources.filter(
          (source) =>
            source.observationVersion.source === snapshotProvider,
        );
        if (
          providerSources.length === 0 ||
          providerSources.length !== sources.length
        ) {
          continue;
        }

        const sourceObservationIds = [
          ...new Set(providerSources.map(
            (source) => source.observationVersion.observationId,
          )),
        ];
        const sourceObservationIdSet = new Set(sourceObservationIds);
        const replacementCandidates = normalized.candidates.filter(
          (candidate) =>
            identityKey(candidate) !== metricIdentity &&
            candidate.sources.some((source) =>
              sourceObservationIds.includes(source.observationId)
            ),
        );
        const issuesForSources = issues.filter((item) =>
          item.sourceObservationIds.some((observationId) =>
            sourceObservationIdSet.has(observationId)
          )
        );

        let selectionStatus: string;
        let selectionReason: string;

        if (replacementCandidates.length > 0) {
          selectionStatus = "WITHDRAWN_RECLASSIFIED";
          selectionReason =
            "Source facts now map to another normalized metric identity.";
        } else if (issuesForSources.length > 0) {
          const issue = issuesForSources[0];
          if (issue.code.startsWith("UNMAPPED_")) {
            selectionStatus = "WITHDRAWN_UNMAPPED";
          } else if (
            issue.code.startsWith("INVALID_") ||
            issue.code.startsWith("INCOMPATIBLE_") ||
            issue.code.startsWith("UNSUPPORTED_") ||
            issue.code.startsWith("NON_ADDITIVE_")
          ) {
            selectionStatus = "WITHDRAWN_INVALID";
          } else {
            selectionStatus = "WITHDRAWN_UNAVAILABLE";
          }
          selectionReason = `${selectionStatus}: ${issue.code} - ${issue.details}`;
        } else {
          const relatedObservationIds = new Set<string>();
          let hasUnmatchedSource = false;

          for (const source of providerSources) {
            const observationVersion = source.observationVersion;
            const observation = observationVersion.observation;
            if (snapshotObservationIds.has(observation.id)) continue;

            const lineageKey = observationLineageKey({
              source: observationVersion.source,
              taxonomy: observation.taxonomy,
              tag: observation.tag,
              unit: observationVersion.unit,
              accessionNumber: observationVersion.accessionNumber,
              filedAt: observationVersion.filedAt,
              filingForm: observationVersion.filingForm,
            });
            const related = lineageKey
              ? currentLineages.get(lineageKey)
              : undefined;

            if (!related || related.size === 0) {
              hasUnmatchedSource = true;
              continue;
            }

            for (const observationId of related) {
              relatedObservationIds.add(observationId);
            }
          }

          if (relatedObservationIds.size === 1 && !hasUnmatchedSource) {
            selectionStatus = "WITHDRAWN_RECLASSIFIED";
            selectionReason =
              "The authoritative source snapshot replaced a source fact with one reporting a different period or context.";
          } else if (relatedObservationIds.size > 1) {
            selectionStatus = "WITHDRAWN_AMBIGUOUS";
            selectionReason =
              "The authoritative source snapshot contains multiple possible replacements; manual review is required.";
          } else {
            selectionStatus = "WITHDRAWN_UNAVAILABLE";
            selectionReason =
              "The source fact was not present in the authoritative snapshot for this coverage period.";
          }
        }

        await tx.normalizedFinancialMetric.update({
          where: { id: previous.id },
          data: {
            currentRevisionId: null,
            selectionStatus,
            selectionPolicyVersion: SELECTION_POLICY_VERSION,
            selectionReason,
            selectionUpdatedAt: new Date(),
          },
        });
        selectionsWithdrawn++;
        issues.push({
          code: selectionStatus,
          metricKey: previous.definition.key,
          periodKey: previous.period.periodKey,
          sourceObservationIds,
          details: selectionReason,
        });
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
      selectionsWithdrawn,
      reconciliationStatus: isAuthoritative
        ? "AUTHORITATIVE"
        : "SKIPPED_INCOMPLETE",
      issues,
    };
  });
}
