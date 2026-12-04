import { createHash } from "node:crypto";
import { canonicalizeDecimal, subtractDecimals } from "./financial-decimal.js";
import { canonicalizeDimensions } from "./financial-dimensions.js";

const MIN_QUARTER_DAYS = 60;
const MAX_QUARTER_DAYS = 130;
const NORMALIZER_VERSION = "financial-normalizer-v1";

export interface FinancialNormalizationFact {
  observationId: string;
  observationVersionId: string;
  contentFingerprint: string;
  precisionStatus: string;
  issuerId: string;
  provider: string;
  sourceNamespace: string;
  sourceMetric: string;
  valueDecimal: string;
  unit: string;
  currency: string | null;
  periodStart: string | null;
  periodEnd: string;
  fiscalYear: number | null;
  fiscalPeriod: string | null;
  filingForm: string | null;
  accessionNumber: string | null;
  filedAt: string | null;
  retrievedAt: string;
  sourceDimensionsJson: string | null;
  metricDefinitionId: string;
  metricKey: string;
  expectedPeriodKind: string;
  valueKind: string;
  canonicalUnit: string | null;
  signConvention: string | null;
  dimensionsKey: string;
  dimensionMappingJson: string | null;
  providerPriority: number;
  mappingPriority: number;
}

export interface FinancialNormalizationSource {
  observationId: string;
  observationVersionId: string;
  operandRole: string;
  operandOrder: number;
}

export interface FinancialNormalizedPeriod {
  periodKey: string;
  periodKind: "INSTANT" | "DURATION";
  durationType: "ANNUAL" | "QUARTERLY" | null;
  fiscalYear: number | null;
  fiscalQuarter: number | null;
  periodStart: string | null;
  periodEnd: string | null;
  measurementDate: string | null;
}

export interface FinancialNormalizationCandidate {
  issuerId: string;
  metricDefinitionId: string;
  metricKey: string;
  dimensionsKey: string;
  period: FinancialNormalizedPeriod;
  valueDecimal: string;
  unit: string;
  currency: string | null;
  valueOrigin: "REPORTED" | "DERIVED";
  filingForm: string | null;
  derivationMethod: string | null;
  algorithmVersion: string;
  derivationParameters: string | null;
  sourceFingerprint: string;
  revisionKey: string;
  sources: FinancialNormalizationSource[];
  provider: string;
  providerPriority: number;
  mappingPriority: number;
  latestFiledAt: string | null;
}

export interface FinancialNormalizationIssue {
  code: string;
  metricKey: string | null;
  periodKey: string | null;
  sourceObservationIds: string[];
  details: string;
}

export interface FinancialNormalizationSelection {
  metricIdentity: string;
  status: "SELECTED" | "CONFLICT";
  candidate: FinancialNormalizationCandidate | null;
  reason: string;
}

export interface FinancialNormalizationResult {
  candidates: FinancialNormalizationCandidate[];
  selections: FinancialNormalizationSelection[];
  issues: FinancialNormalizationIssue[];
}

interface ClassifiedFact {
  fact: FinancialNormalizationFact;
  dimensionsKey: string;
  periodKind: "INSTANT" | "DURATION";
  durationType: "ANNUAL" | "QUARTERLY" | null;
  quarterIndex: number | null;
  isCumulative: boolean;
}

interface CumulativePeriod {
  quarterIndex: number;
  start: string;
  end: string;
  valueDecimal: string;
  fact: FinancialNormalizationFact;
}

function hash(value: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex");
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function daysInclusive(start: string, end: string): number {
  if (!isValidDate(start) || !isValidDate(end)) return -1;
  const startTime = Date.parse(`${start}T00:00:00.000Z`);
  const endTime = Date.parse(`${end}T00:00:00.000Z`);
  return Math.round((endTime - startTime) / 86_400_000) + 1;
}

function nextDay(date: string): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

function makePeriodKey(
  kind: "INSTANT" | "DURATION",
  durationType: "ANNUAL" | "QUARTERLY" | null,
  fiscalYear: number | null,
  fiscalQuarter: number | null,
  periodStart: string | null,
  periodEnd: string | null,
  measurementDate: string | null,
): string {
  if (kind === "INSTANT") {
    if (!measurementDate) {
      throw new Error("Instant financial periods require a measurement date.");
    }

    return `INSTANT:${measurementDate}`;
  }

  if (!durationType || fiscalYear === null || !periodStart || !periodEnd) {
    throw new Error("Duration financial period is missing fiscal boundaries.");
  }

  const durationLabel = durationType === "ANNUAL"
    ? `ANNUAL:FY${fiscalYear}`
    : `QUARTERLY:FY${fiscalYear}:Q${fiscalQuarter}`;

  return `DURATION:${durationLabel}:${periodStart}:${periodEnd}`;
}

function createCandidate(input: {
  fact: FinancialNormalizationFact;
  dimensionsKey: string;
  period: FinancialNormalizedPeriod;
  valueDecimal: string;
  valueOrigin: "REPORTED" | "DERIVED";
  derivationMethod: string | null;
  sourceFacts: Array<{
    fact: FinancialNormalizationFact;
    operandRole: string;
    operandOrder: number;
  }>;
}): FinancialNormalizationCandidate {
  const algorithmVersion = input.valueOrigin === "DERIVED"
    ? NORMALIZER_VERSION
    : "reported-fact-v1";
  const sources = input.sourceFacts.map((source) => ({
    observationId: source.fact.observationId,
    observationVersionId: source.fact.observationVersionId,
    operandRole: source.operandRole,
    operandOrder: source.operandOrder,
  }));
  const sourceFingerprint = hash([
    input.derivationMethod,
    algorithmVersion,
    input.sourceFacts.map(({ fact, operandRole, operandOrder }) => [
      fact.observationVersionId,
      fact.contentFingerprint,
      operandRole,
      operandOrder,
    ]),
  ]);
  const revisionKey = hash([
    input.fact.issuerId,
    input.fact.metricDefinitionId,
    input.dimensionsKey,
    input.period.periodKey,
    input.valueDecimal,
    input.valueOrigin,
    input.derivationMethod,
    algorithmVersion,
    sourceFingerprint,
  ]);
  const filedDates = input.sourceFacts
    .map(({ fact }) => fact.filedAt)
    .filter((date): date is string => date !== null)
    .sort();

  return {
    issuerId: input.fact.issuerId,
    metricDefinitionId: input.fact.metricDefinitionId,
    metricKey: input.fact.metricKey,
    dimensionsKey: input.dimensionsKey,
    period: input.period,
    valueDecimal: canonicalizeDecimal(input.valueDecimal),
    unit: input.fact.unit,
    currency: input.fact.currency,
    valueOrigin: input.valueOrigin,
    filingForm: input.fact.filingForm,
    derivationMethod: input.derivationMethod,
    algorithmVersion,
    derivationParameters: input.valueOrigin === "DERIVED"
      ? JSON.stringify({ formula: "current - prior" })
      : null,
    sourceFingerprint,
    revisionKey,
    sources,
    provider: input.fact.provider,
    providerPriority: input.fact.providerPriority,
    mappingPriority: input.fact.mappingPriority,
    latestFiledAt: filedDates.at(-1) ?? null,
  };
}

function makeDurationPeriod(
  durationType: "ANNUAL" | "QUARTERLY",
  fiscalYear: number,
  fiscalQuarter: number | null,
  start: string,
  end: string,
): FinancialNormalizedPeriod {
  const period = {
    periodKind: "DURATION" as const,
    durationType,
    fiscalYear,
    fiscalQuarter,
    periodStart: start,
    periodEnd: end,
    measurementDate: null,
    periodKey: "",
  };
  period.periodKey = makePeriodKey(
    period.periodKind,
    period.durationType,
    period.fiscalYear,
    period.fiscalQuarter,
    period.periodStart,
    period.periodEnd,
    period.measurementDate,
  );
  return period;
}

function makeInstantPeriod(date: string): FinancialNormalizedPeriod {
  const period = {
    periodKey: "",
    periodKind: "INSTANT" as const,
    durationType: null,
    fiscalYear: null,
    fiscalQuarter: null,
    periodStart: null,
    periodEnd: null,
    measurementDate: date,
  };
  period.periodKey = makePeriodKey(
    period.periodKind,
    period.durationType,
    period.fiscalYear,
    period.fiscalQuarter,
    period.periodStart,
    period.periodEnd,
    period.measurementDate,
  );
  return period;
}

function isEmptySourceDimensions(value: string | null): boolean {
  if (!value) return true;

  try {
    const parsed: unknown = JSON.parse(value);
    return parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      Object.keys(parsed).length === 0;
  } catch {
    return false;
  }
}

function issue(
  code: string,
  fact: FinancialNormalizationFact,
  details: string,
  periodKey: string | null = null,
): FinancialNormalizationIssue {
  return {
    code,
    metricKey: fact.metricKey,
    periodKey,
    sourceObservationIds: [fact.observationId],
    details,
  };
}

function unitMatchesValueKind(valueKind: string, unit: string): boolean {
  switch (valueKind) {
    case "CURRENCY_AMOUNT":
      return /^[A-Z]{3}$/.test(unit);
    case "CURRENCY_PER_SHARE":
      return /^[A-Z]{3}\/shares?$/i.test(unit);
    case "SHARE_COUNT":
      return /^shares?$/i.test(unit);
    default:
      return false;
  }
}

function classifyFact(
  fact: FinancialNormalizationFact,
  issues: FinancialNormalizationIssue[],
): ClassifiedFact | null {
  if (!isValidDate(fact.periodEnd)) {
    issues.push(issue("INVALID_PERIOD_END", fact, "Source period end is invalid."));
    return null;
  }

  if (fact.periodStart === null) {
    if (fact.expectedPeriodKind !== "INSTANT") {
      issues.push(issue(
        "INCOMPATIBLE_PERIOD_KIND",
        fact,
        "An instant source fact cannot populate a duration metric.",
      ));
      return null;
    }

    return {
      fact,
      dimensionsKey: canonicalizeDimensions(fact.dimensionsKey),
      periodKind: "INSTANT",
      durationType: null,
      quarterIndex: null,
      isCumulative: false,
    };
  }

  if (fact.expectedPeriodKind !== "DURATION") {
    issues.push(issue(
      "INCOMPATIBLE_PERIOD_KIND",
      fact,
      "A duration source fact cannot populate an instant metric.",
    ));
    return null;
  }

  if (!isValidDate(fact.periodStart)) {
    issues.push(issue("INVALID_PERIOD_START", fact, "Source period start is invalid."));
    return null;
  }

  const days = daysInclusive(fact.periodStart, fact.periodEnd);
  const fiscalPeriod = fact.fiscalPeriod?.toUpperCase() ?? "";
  const year = fact.fiscalYear;

  if (year === null) {
    issues.push(issue(
      "MISSING_FISCAL_YEAR",
      fact,
      "A duration fact without a fiscal year cannot be normalized.",
    ));
    return null;
  }

  if (days <= 0) {
    issues.push(issue("INVALID_DURATION", fact, "Source duration is invalid."));
    return null;
  }

  if (fiscalPeriod === "FY" && days >= 330 && days <= 400) {
    return {
      fact,
      dimensionsKey: canonicalizeDimensions(fact.dimensionsKey),
      periodKind: "DURATION",
      durationType: "ANNUAL",
      quarterIndex: 4,
      isCumulative: true,
    };
  }

  const quarter = fiscalPeriod === "FY" || fiscalPeriod === "Q4"
    ? 4
    : fiscalPeriod === "Q1"
      ? 1
      : fiscalPeriod === "Q2"
        ? 2
        : fiscalPeriod === "Q3"
          ? 3
          : null;

  if (
    quarter !== null &&
    days >= MIN_QUARTER_DAYS &&
    days <= MAX_QUARTER_DAYS
  ) {
    return {
      fact,
      dimensionsKey: canonicalizeDimensions(fact.dimensionsKey),
      periodKind: "DURATION",
      durationType: "QUARTERLY",
      quarterIndex: quarter,
      isCumulative: quarter === 1,
    };
  }

  const cumulativeRanges: Record<number, [number, number]> = {
    2: [131, 250],
    3: [131, 340],
  };

  const cumulativeRange = quarter === null
    ? undefined
    : cumulativeRanges[quarter];

  if (
    cumulativeRange &&
    days >= cumulativeRange[0] &&
    days <= cumulativeRange[1]
  ) {
    return {
      fact,
      dimensionsKey: canonicalizeDimensions(fact.dimensionsKey),
      periodKind: "DURATION",
      durationType: "QUARTERLY",
      quarterIndex: quarter,
      isCumulative: true,
    };
  }

  issues.push(issue(
    "UNSUPPORTED_DURATION",
    fact,
    `SEC fiscal period ${fiscalPeriod || "(missing)"} spans ${days} days and cannot be classified safely.`,
  ));
  return null;
}

function factRankDate(fact: FinancialNormalizationFact): string {
  return fact.filedAt ?? "";
}

function isAmendment(form: string | null): boolean {
  return form?.toUpperCase().endsWith("/A") ?? false;
}

function chooseLatestCumulative(
  periods: CumulativePeriod[],
  issues: FinancialNormalizationIssue[],
): Map<number, CumulativePeriod> {
  const byQuarter = new Map<number, CumulativePeriod[]>();

  for (const period of periods) {
    const group = byQuarter.get(period.quarterIndex) ?? [];
    group.push(period);
    byQuarter.set(period.quarterIndex, group);
  }

  const chosen = new Map<number, CumulativePeriod>();

  for (const [quarterIndex, group] of byQuarter) {
    group.sort((left, right) => {
      const filedComparison =
        factRankDate(right.fact).localeCompare(factRankDate(left.fact));
      if (filedComparison !== 0) return filedComparison;

      const amendmentComparison =
        Number(isAmendment(right.fact.filingForm)) -
        Number(isAmendment(left.fact.filingForm));
      if (amendmentComparison !== 0) return amendmentComparison;

      const accessionComparison =
        (left.fact.accessionNumber ?? "").localeCompare(
          right.fact.accessionNumber ?? "",
        );
      if (accessionComparison !== 0) return accessionComparison;

      return left.fact.contentFingerprint.localeCompare(
        right.fact.contentFingerprint,
      );
    });

    const best = group[0];
    const tied = group.filter((candidate) =>
      factRankDate(candidate.fact) === factRankDate(best.fact) &&
      isAmendment(candidate.fact.filingForm) ===
        isAmendment(best.fact.filingForm)
    );
    const distinctValues = new Set(
      tied.map((candidate) => candidate.valueDecimal),
    );

    if (distinctValues.size > 1) {
      issues.push({
        code: "AMBIGUOUS_CUMULATIVE_OBSERVATION",
        metricKey: best.fact.metricKey,
        periodKey: null,
        sourceObservationIds: tied.map((item) => item.fact.observationId),
        details: `Conflicting filings for cumulative fiscal period ${quarterIndex} have no deterministic precedence.`,
      });
      continue;
    }

    chosen.set(quarterIndex, best);
  }

  return chosen;
}

function normalizeLatestVersions(
  facts: FinancialNormalizationFact[],
  issues: FinancialNormalizationIssue[],
): FinancialNormalizationFact[] {
  const byObservation = new Map<string, FinancialNormalizationFact[]>();

  for (const fact of facts) {
    const group = byObservation.get(fact.observationId) ?? [];
    group.push(fact);
    byObservation.set(fact.observationId, group);
  }

  const latest: FinancialNormalizationFact[] = [];

  for (const group of byObservation.values()) {
    group.sort((left, right) =>
      Number(right.precisionStatus === "SOURCE_EXACT") -
        Number(left.precisionStatus === "SOURCE_EXACT") ||
      right.retrievedAt.localeCompare(left.retrievedAt) ||
      right.contentFingerprint.localeCompare(left.contentFingerprint)
    );

    const newest = group[0];
    const sameTimestamp = group.filter(
      (candidate) =>
        candidate.retrievedAt === newest.retrievedAt &&
        candidate.precisionStatus === newest.precisionStatus,
    );
    const values = new Set(sameTimestamp.map((item) => item.valueDecimal));

    if (values.size > 1) {
      issues.push({
        code: "AMBIGUOUS_OBSERVATION_VERSION",
        metricKey: newest.metricKey,
        periodKey: null,
        sourceObservationIds: [newest.observationId],
        details: "The latest source versions have the same retrieval time but different values.",
      });
      continue;
    }

    latest.push(newest);
  }

  return latest;
}

function makeReportedCandidate(
  classified: ClassifiedFact,
): FinancialNormalizationCandidate {
  const { fact } = classified;
  const period = classified.periodKind === "INSTANT"
    ? makeInstantPeriod(fact.periodEnd)
    : makeDurationPeriod(
      classified.durationType!,
      fact.fiscalYear!,
      classified.durationType === "QUARTERLY"
        ? classified.quarterIndex
        : null,
      fact.periodStart!,
      fact.periodEnd,
    );

  return createCandidate({
    fact,
    dimensionsKey: classified.dimensionsKey,
    period,
    valueDecimal: fact.valueDecimal,
    valueOrigin: "REPORTED",
    derivationMethod: null,
    sourceFacts: [{
      fact,
      operandRole: "REPORTED",
      operandOrder: 1,
    }],
  });
}

function candidateIdentity(
  candidate: FinancialNormalizationCandidate,
): string {
  return JSON.stringify([
    candidate.issuerId,
    candidate.period.periodKey,
    candidate.metricDefinitionId,
    candidate.dimensionsKey,
  ]);
}

function selectCandidates(
  candidates: FinancialNormalizationCandidate[],
  issues: FinancialNormalizationIssue[],
): FinancialNormalizationSelection[] {
  const groups = new Map<string, FinancialNormalizationCandidate[]>();

  for (const candidate of candidates) {
    const key = candidateIdentity(candidate);
    const group = groups.get(key) ?? [];
    group.push(candidate);
    groups.set(key, group);
  }

  const selections: FinancialNormalizationSelection[] = [];

  for (const [metricIdentity, group] of groups) {
    const reportedCandidates = group.filter(
      (candidate) => candidate.valueOrigin === "REPORTED",
    );
    const originPreferredCandidates = reportedCandidates.length > 0
      ? reportedCandidates
      : group;
    const providers = [
      ...new Set(originPreferredCandidates.map((item) => item.provider)),
    ];
    const providerRanks = new Map<string, number>();

    for (const candidate of originPreferredCandidates) {
      const current = providerRanks.get(candidate.provider);
      if (current === undefined || candidate.providerPriority < current) {
        providerRanks.set(candidate.provider, candidate.providerPriority);
      }
    }

    const bestProviderRank = Math.min(...providerRanks.values());
    const preferredProviders = providers.filter(
      (provider) => providerRanks.get(provider) === bestProviderRank,
    );
    const preferredCandidates = originPreferredCandidates.filter((candidate) =>
      preferredProviders.includes(candidate.provider)
    );
    const units = new Set(
      preferredCandidates.map((candidate) =>
        JSON.stringify([candidate.unit, candidate.currency]),
      ),
    );

    if (units.size > 1) {
      issues.push({
        code: "INCOMPATIBLE_UNIT_OR_CURRENCY",
        metricKey: preferredCandidates[0].metricKey,
        periodKey: preferredCandidates[0].period.periodKey,
        sourceObservationIds: preferredCandidates.flatMap((candidate) =>
          candidate.sources.map((source) => source.observationId)
        ),
        details:
          "The highest-priority observations use different units or currencies and cannot be compared safely.",
      });
      selections.push({
        metricIdentity,
        status: "CONFLICT",
        candidate: null,
        reason: "Incompatible units or currencies.",
      });
      continue;
    }

    const providerValues = new Set(
      preferredCandidates.map((candidate) => candidate.valueDecimal),
    );

    if (preferredProviders.length > 1 && providerValues.size > 1) {
      issues.push({
        code: "AMBIGUOUS_PROVIDER_CONFLICT",
        metricKey: preferredCandidates[0].metricKey,
        periodKey: preferredCandidates[0].period.periodKey,
        sourceObservationIds: preferredCandidates.flatMap((candidate) =>
          candidate.sources.map((source) => source.observationVersionId)
        ),
        details: "Providers with equal configured priority report conflicting values.",
      });
      selections.push({
        metricIdentity,
        status: "CONFLICT",
        candidate: null,
        reason: "Conflicting equally preferred providers.",
      });
      continue;
    }

    const selectedProvider = [...preferredProviders].sort()[0];
    const providerCandidates = preferredCandidates.filter(
      (candidate) => candidate.provider === selectedProvider,
    );

    providerCandidates.sort((left, right) => {
      const originComparison =
        Number(right.valueOrigin === "REPORTED") -
        Number(left.valueOrigin === "REPORTED");
      if (originComparison !== 0) return originComparison;

      const filedComparison =
        (right.latestFiledAt ?? "").localeCompare(left.latestFiledAt ?? "");
      if (filedComparison !== 0) return filedComparison;

      const amendmentComparison =
        Number(isAmendment(right.filingForm)) -
        Number(isAmendment(left.filingForm));
      if (amendmentComparison !== 0) return amendmentComparison;

      const algorithmComparison = right.algorithmVersion.localeCompare(
        left.algorithmVersion,
        undefined,
        { numeric: true },
      );
      if (algorithmComparison !== 0) return algorithmComparison;

      if (left.mappingPriority !== right.mappingPriority) {
        return left.mappingPriority - right.mappingPriority;
      }

      return left.revisionKey.localeCompare(right.revisionKey);
    });

    const best = providerCandidates[0];
    const bestFiledAt = best.latestFiledAt ?? "";
    const tied = providerCandidates.filter((candidate) =>
      (candidate.latestFiledAt ?? "") === bestFiledAt &&
      candidate.valueOrigin === best.valueOrigin &&
      isAmendment(candidate.filingForm) ===
        isAmendment(best.filingForm) &&
      candidate.algorithmVersion === best.algorithmVersion &&
      candidate.mappingPriority === best.mappingPriority
    );

    if (new Set(tied.map((candidate) => candidate.valueDecimal)).size > 1) {
      issues.push({
        code: "AMBIGUOUS_REPORTED_VALUE",
        metricKey: best.metricKey,
        periodKey: best.period.periodKey,
        sourceObservationIds: tied.flatMap((candidate) =>
          candidate.sources.map((source) => source.observationId)
        ),
        details: "The highest-ranked compatible observations conflict.",
      });
      selections.push({
        metricIdentity,
        status: "CONFLICT",
        candidate: null,
        reason: "Conflicting observations at the highest selection rank.",
      });
      continue;
    }

    selections.push({
      metricIdentity,
      status: "SELECTED",
      candidate: best,
      reason:
        `${best.valueOrigin} value selected under reported-value, filing-date, amendment, algorithm-version, and mapping precedence.`,
    });
  }

  return selections;
}

export function normalizeFinancialFacts(
  inputFacts: FinancialNormalizationFact[],
): FinancialNormalizationResult {
  const issues: FinancialNormalizationIssue[] = [];
  const latestFacts = normalizeLatestVersions(inputFacts, issues);
  const classified: ClassifiedFact[] = [];
  const candidates: FinancialNormalizationCandidate[] = [];

  for (const fact of latestFacts) {
    if (
      fact.sourceDimensionsJson &&
      !isEmptySourceDimensions(fact.sourceDimensionsJson) &&
      !fact.dimensionMappingJson
    ) {
      issues.push(issue(
        "UNMAPPED_SOURCE_DIMENSIONS",
        fact,
        "Raw provider dimensions are preserved, but no approved mapping exists for them.",
      ));
      continue;
    }

    const mappedDimensions = fact.dimensionMappingJson
      ? canonicalizeDimensions(
        JSON.stringify({
          ...JSON.parse(fact.dimensionsKey) as Record<string, unknown>,
          ...JSON.parse(fact.dimensionMappingJson) as Record<string, unknown>,
        }),
      )
      : canonicalizeDimensions(fact.dimensionsKey);
    const factWithDimensions = { ...fact, dimensionsKey: mappedDimensions };

    if (!unitMatchesValueKind(fact.valueKind, fact.unit)) {
      issues.push(issue(
        "INCOMPATIBLE_VALUE_UNIT",
        fact,
        `Source unit ${fact.unit} is not compatible with metric value kind ${fact.valueKind}.`,
      ));
      continue;
    }

    if (fact.canonicalUnit && fact.canonicalUnit !== fact.unit) {
      issues.push(issue(
        "INCOMPATIBLE_UNIT",
        fact,
        `Source unit ${fact.unit} does not match canonical unit ${fact.canonicalUnit}; no conversion is configured.`,
      ));
      continue;
    }

    const classification = classifyFact(factWithDimensions, issues);
    if (!classification) continue;

    classified.push(classification);

    if (
      classification.durationType === "ANNUAL" ||
      !classification.isCumulative ||
      classification.quarterIndex === 1
    ) {
      candidates.push(makeReportedCandidate(classification));
    }

    if (
      classification.isCumulative &&
      classification.quarterIndex !== 1 &&
      fact.valueKind !== "CURRENCY_AMOUNT"
    ) {
      issues.push(issue(
        "NON_ADDITIVE_METRIC_CANNOT_DERIVE_QUARTER",
        fact,
        `Cumulative ${fact.valueKind} values cannot be subtracted to derive a standalone quarter.`,
      ));
    }
  }

  const cumulativeGroups = new Map<string, ClassifiedFact[]>();

  for (const fact of classified) {
    if (
      !fact.isCumulative ||
      fact.quarterIndex === null ||
      fact.fact.valueKind !== "CURRENCY_AMOUNT"
    ) {
      continue;
    }

    const groupKey = JSON.stringify([
      fact.fact.issuerId,
      fact.fact.provider,
      fact.fact.sourceNamespace,
      fact.fact.sourceMetric,
      fact.fact.metricDefinitionId,
      fact.dimensionsKey,
      fact.fact.unit,
      fact.fact.currency,
      fact.fact.fiscalYear,
      fact.fact.periodStart,
    ]);
    const group = cumulativeGroups.get(groupKey) ?? [];
    group.push(fact);
    cumulativeGroups.set(groupKey, group);
  }

  for (const group of cumulativeGroups.values()) {
    const periodCandidates: CumulativePeriod[] = group.map((item) => ({
      quarterIndex: item.quarterIndex!,
      start: item.fact.periodStart!,
      end: item.fact.periodEnd,
      valueDecimal: canonicalizeDecimal(item.fact.valueDecimal),
      fact: item.fact,
    }));
    const byQuarter = chooseLatestCumulative(periodCandidates, issues);

    for (const quarterIndex of [2, 3, 4]) {
      const current = byQuarter.get(quarterIndex);
      if (!current) continue;

      const previous = byQuarter.get(quarterIndex - 1);

      if (!previous) {
        issues.push(issue(
          "MISSING_CUMULATIVE_PERIOD",
          current.fact,
          `Cannot derive Q${quarterIndex} without the preceding cumulative period.`,
        ));
        continue;
      }

      const quarterDays = daysInclusive(
        nextDay(previous.end),
        current.end,
      );

      if (
        quarterDays < MIN_QUARTER_DAYS ||
        quarterDays > MAX_QUARTER_DAYS
      ) {
        issues.push(issue(
          "INCOMPATIBLE_CUMULATIVE_PERIODS",
          current.fact,
          `Cumulative periods are ${quarterDays} days apart, outside the accepted quarter range.`,
        ));
        continue;
      }

      const derivedValue = subtractDecimals(
        current.valueDecimal,
        previous.valueDecimal,
      );
      const fiscalYear = current.fact.fiscalYear;

      if (fiscalYear === null) {
        issues.push(issue(
          "MISSING_FISCAL_YEAR",
          current.fact,
          "Derived quarter has no fiscal year.",
        ));
        continue;
      }

      const period = makeDurationPeriod(
        "QUARTERLY",
        fiscalYear,
        quarterIndex,
        nextDay(previous.end),
        current.end,
      );

      candidates.push(createCandidate({
        fact: current.fact,
        dimensionsKey: group[0].dimensionsKey,
        period,
        valueDecimal: derivedValue,
        valueOrigin: "DERIVED",
        derivationMethod: "YTD_CURRENT_MINUS_PRIOR",
        sourceFacts: [
          {
            fact: current.fact,
            operandRole: "MINUEND",
            operandOrder: 1,
          },
          {
            fact: previous.fact,
            operandRole: "SUBTRAHEND",
            operandOrder: 2,
          },
        ],
      }));
    }
  }

  const selections = selectCandidates(candidates, issues);

  return {
    candidates,
    selections,
    issues,
  };
}
