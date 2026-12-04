
import { prisma } from "../../lib/prisma.js";
import type {
  SecFactObservation,
  SecFinancialDataResult,
} from "./sec-facts-service.js";
import { createObservationKey } from "./sec-observation-key.js";

export interface PersistSecObservationsResult {
  instrumentId: string;
  received: number;
  inserted: number;
  alreadyExisted: number;
}

function toDate(value: string | null): Date | null {
  if (!value) return null;

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(`${value}T00:00:00.000Z`))
  ) {
    throw new Error(`Invalid SEC date: ${value}`);
  }

  return new Date(`${value}T00:00:00.000Z`);
}

function createSourceUrl(cik: string): string {
  if (!/^\d{10}$/.test(cik)) {
    throw new Error("SEC CIK must contain exactly 10 digits.");
  }

  return `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`;
}

function buildObservationData(
  instrumentId: string,
  observation: SecFactObservation,
  sourceUrl: string,
) {
  const observationKey = createObservationKey({
    instrumentId,
    taxonomy: observation.taxonomy,
    tag: observation.tag,
    unit: observation.unit,
    start: observation.start,
    end: observation.end,
    accessionNumber: observation.accessionNumber,
    filed: observation.filed,
    form: observation.form,
  });

  const periodEnd = toDate(observation.end);

  if (!periodEnd) {
    throw new Error("SEC observation period end is required.");
  }

  return {
    instrumentId,
    metric: observation.metric,
    taxonomy: observation.taxonomy,
    tag: observation.tag,
    value: observation.value,
    unit: observation.unit,
    periodStart: toDate(observation.start),
    periodEnd,
    fiscalYear: observation.fiscalYear,
    fiscalPeriod: observation.fiscalPeriod,
    frame: null,
    source: "SEC_EDGAR",
    sourceUrl,
    filingForm: observation.form,
    accessionNumber: observation.accessionNumber,
    filedAt: toDate(observation.filed),
    observationKey,
  };
}

export async function persistSecObservations(
  instrumentId: string,
  result: SecFinancialDataResult,
): Promise<PersistSecObservationsResult> {
  const normalizedInstrumentId = instrumentId.trim();

  if (!normalizedInstrumentId) {
    throw new Error("Instrument ID is required.");
  }

  if (result.source !== "SEC_EDGAR") {
    throw new Error("Unsupported financial data source.");
  }

  const sourceUrl = createSourceUrl(result.cik);

  let inserted = 0;
  let alreadyExisted = 0;

  await prisma.$transaction(async (tx) => {
    const instrument = await tx.instrument.findUnique({
      where: { id: normalizedInstrumentId },
      select: { id: true },
    });

    if (!instrument) {
      throw new Error(
        `Instrument not found: ${normalizedInstrumentId}`,
      );
    }

    for (const observation of result.observations) {
      if (!Number.isFinite(observation.value)) {
        throw new Error(
          `Invalid SEC observation value for ${observation.metric}.`,
        );
      }

      const data = buildObservationData(
        normalizedInstrumentId,
        observation,
        sourceUrl,
      );

      const existing = await tx.financialObservation.findUnique({
        where: { observationKey: data.observationKey },
        select: { id: true },
      });

      if (existing) {
        alreadyExisted++;
      } else {
        inserted++;
      }

      await tx.financialObservation.upsert({
        where: {
          observationKey: data.observationKey,
        },
        create: data,
        update: {
          metric: data.metric,
          value: data.value,
          fiscalYear: data.fiscalYear,
          fiscalPeriod: data.fiscalPeriod,
          periodStart: data.periodStart,
          periodEnd: data.periodEnd,
          frame: data.frame,
          sourceUrl: data.sourceUrl,
          filingForm: data.filingForm,
          accessionNumber: data.accessionNumber,
          filedAt: data.filedAt,
          retrievedAt: new Date(),
        },
      });
    }
  });

  return {
    instrumentId: normalizedInstrumentId,
    received: result.observations.length,
    inserted,
    alreadyExisted,
  };
}
