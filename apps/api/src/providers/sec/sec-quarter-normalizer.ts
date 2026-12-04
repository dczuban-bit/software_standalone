
import type { SecFactObservation } from "./sec-facts-service.js";

export interface SecQuarterNormalizationResult {
  reportedObservations: SecFactObservation[];
  derivedObservations: SecFactObservation[];
  limitations: string[];
}

const MIN_QUARTER_DAYS = 60;
const MAX_QUARTER_DAYS = 130;

function daysBetween(start: string, end: string): number {
  const startTime = Date.parse(`${start}T00:00:00Z`);
  const endTime = Date.parse(`${end}T00:00:00Z`);

  if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
    return -1;
  }

  return Math.round((endTime - startTime) / 86_400_000);
}

function addOneDay(date: string): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

function groupKey(fact: SecFactObservation): string {
  return [
    fact.metric,
    fact.taxonomy,
    fact.tag,
    fact.unit,
    fact.fiscalYear,
    fact.start ?? "",
  ].join("|");
}

function periodKey(fact: SecFactObservation): string {
  return `${fact.start}|${fact.end}`;
}

function preferLatestFiled(
  existing: SecFactObservation,
  candidate: SecFactObservation
): SecFactObservation {
  const existingDate = existing.filed ?? "";
  const candidateDate = candidate.filed ?? "";

  return candidateDate > existingDate ? candidate : existing;
}

function quarterLabel(
  fiscalPeriod: string | null | undefined
): string | null {
  if (!fiscalPeriod) return null;

  const normalized = fiscalPeriod.toUpperCase();

  if (normalized === "FY") return "Q4";
  if (normalized === "Q2") return "Q2";
  if (normalized === "Q3") return "Q3";

  return null;
}

/**
 * Derives standalone quarters from cumulative SEC observations.
 *
 * Examples:
 * Q2 = six-month YTD - three-month YTD
 * Q3 = nine-month YTD - six-month YTD
 * Q4 = annual - nine-month YTD
 *
 * Original observations are never modified or discarded.
 */
export function normalizeSecQuarters(
  observations: SecFactObservation[]
): SecQuarterNormalizationResult {
  const groups = new Map<string, SecFactObservation[]>();

  for (const observation of observations) {
    if (!observation.start) continue;

    const key = groupKey(observation);
    const group = groups.get(key) ?? [];
    group.push(observation);
    groups.set(key, group);
  }

  const derivedObservations: SecFactObservation[] = [];

  for (const group of groups.values()) {
    // Keep the latest filing for each exact cumulative period.
    const byPeriod = new Map<string, SecFactObservation>();

    for (const observation of group) {
      const key = periodKey(observation);
      const existing = byPeriod.get(key);

      byPeriod.set(
        key,
        existing
          ? preferLatestFiled(existing, observation)
          : observation
      );
    }

    const cumulativePeriods = [...byPeriod.values()].sort(
      (a, b) => a.end.localeCompare(b.end)
    );

    for (let index = 1; index < cumulativePeriods.length; index++) {
      const previous = cumulativePeriods[index - 1];
      const current = cumulativePeriods[index];

      const quarterDays = daysBetween(previous.end, current.end);

      if (
        quarterDays < MIN_QUARTER_DAYS ||
        quarterDays > MAX_QUARTER_DAYS
      ) {
        continue;
      }

      const label = quarterLabel(current.fiscalPeriod);

      // Only derive periods whose SEC fiscal-period label is understood.
      if (!label) continue;

      // Both observations must represent cumulative periods from the
      // same fiscal-year start. The grouping key enforces this.
      const derivedValue = current.value - previous.value;

      if (!Number.isFinite(derivedValue)) continue;

      derivedObservations.push({
        ...current,
        value: derivedValue,
        start: addOneDay(previous.end),
        fiscalPeriod: label,
      });
    }
  }

  return {
    reportedObservations: observations,
    derivedObservations,
    limitations: [
      "Reported SEC observations are preserved unchanged.",
      "Derived quarters require matching metric, taxonomy, tag, unit, fiscal year, and fiscal-year start.",
      "Only consecutive cumulative periods approximately one quarter apart are used.",
      "A missing or inconsistent cumulative period is not estimated.",
      "This module does not convert currencies or units.",
      "This module does not resolve all SEC amendments, restatements, or segment-specific reporting.",
    ],
  };
}
