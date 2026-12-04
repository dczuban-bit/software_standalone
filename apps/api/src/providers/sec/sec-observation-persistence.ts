import { createHash } from "node:crypto";
import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import {
  canonicalizeDecimal,
  decimalToNumber,
} from "../financial/financial-decimal.js";
import type {
  SecFactObservation,
  SecFinancialDataResult,
} from "./sec-facts-service.js";
import { createObservationKey } from "./sec-observation-key.js";

export interface PersistSecObservationsResult {
  instrumentId: string;
  issuerId: string;
  received: number;
  inserted: number;
  alreadyExisted: number;
  versionsInserted: number;
  versionsAlreadyExisted: number;
  observationIds: string[];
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

function currencyFromUnit(unit: string): string | null {
  const match = /^([A-Z]{3})(?:\/|$)/.exec(unit);
  return match?.[1] ?? null;
}

function buildObservationData(
  instrumentId: string,
  issuerId: string,
  observation: SecFactObservation,
  sourceUrl: string,
  retrievedAt: string,
) {
  const valueDecimal = canonicalizeDecimal(
    observation.valueDecimal ?? observation.value,
  );
  const observationKey = createObservationKey({
    issuerId,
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
    parent: {
      instrumentId,
      issuerId,
      metric: observation.metric,
      taxonomy: observation.taxonomy,
      tag: observation.tag,
      value: decimalToNumber(valueDecimal),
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
    },
    version: {
      valueDecimal,
      precisionStatus: "SOURCE_EXACT",
      currency: currencyFromUnit(observation.unit),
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
      sourceDimensionsJson: observation.sourceDimensionsJson,
      retrievedAt: new Date(retrievedAt),
    },
  };
}

function fingerprintVersion(
  version: ReturnType<typeof buildObservationData>["version"],
): string {
  const content = JSON.stringify([
    version.valueDecimal,
    version.currency,
    version.unit,
    version.periodStart?.toISOString() ?? null,
    version.periodEnd.toISOString(),
    version.fiscalYear,
    version.fiscalPeriod,
    version.frame,
    version.source,
    version.sourceUrl,
    version.filingForm,
    version.accessionNumber,
    version.filedAt?.toISOString() ?? null,
    version.sourceDimensionsJson,
  ]);

  return createHash("sha256").update(content).digest("hex");
}

async function resolveIssuer(
  tx: Prisma.TransactionClient,
  instrumentId: string,
  cik: string,
  entityName: string,
): Promise<string> {
  const instrument = await tx.instrument.findUnique({
    where: { id: instrumentId },
    select: { id: true, issuerId: true },
  });

  if (!instrument) {
    throw new Error(`Instrument not found: ${instrumentId}`);
  }

  const identifier = await tx.issuerIdentifier.findUnique({
    where: {
      provider_identifierType_identifierValue: {
        provider: "SEC_EDGAR",
        identifierType: "CIK",
        identifierValue: cik,
      },
    },
    select: { issuerId: true },
  });

  if (identifier) {
    if (instrument.issuerId && instrument.issuerId !== identifier.issuerId) {
      throw new Error(
        "Instrument is already associated with a different issuer; identity review is required.",
      );
    }

    if (!instrument.issuerId) {
      await tx.instrument.update({
        where: { id: instrument.id },
        data: { issuerId: identifier.issuerId },
      });
    }

    return identifier.issuerId;
  }

  if (instrument.issuerId) {
    throw new Error(
      "Instrument has an issuer association without a matching SEC CIK; identity review is required.",
    );
  }

  const issuer = await tx.issuer.create({
    data: {
      legalName: entityName,
      identifiers: {
        create: {
          provider: "SEC_EDGAR",
          identifierType: "CIK",
          identifierValue: cik,
        },
      },
    },
    select: { id: true },
  });

  await tx.instrument.update({
    where: { id: instrument.id },
    data: { issuerId: issuer.id },
  });

  return issuer.id;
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
  let versionsInserted = 0;
  let versionsAlreadyExisted = 0;
  let issuerId = "";
  const observationIds = new Set<string>();

  await prisma.$transaction(async (tx) => {
    issuerId = await resolveIssuer(
      tx,
      normalizedInstrumentId,
      result.cik,
      result.entityName,
    );

    for (const observation of result.observations) {
      const data = buildObservationData(
        normalizedInstrumentId,
        issuerId,
        observation,
        sourceUrl,
        result.retrievedAt,
      );
      const existing = await tx.financialObservation.findUnique({
        where: { observationKey: data.parent.observationKey },
        select: { id: true, issuerId: true },
      });

      let observationId: string;

      if (existing) {
        if (existing.issuerId !== issuerId) {
          throw new Error(
            "Stored SEC observation has an inconsistent issuer association.",
          );
        }

        observationId = existing.id;
        alreadyExisted++;
      } else {
        const created = await tx.financialObservation.create({
          data: data.parent,
          select: { id: true },
        });

        observationId = created.id;
        inserted++;
      }
      observationIds.add(observationId);

      const contentFingerprint = fingerprintVersion(data.version);
      const existingVersion =
        await tx.financialObservationVersion.findUnique({
          where: {
            observationId_contentFingerprint: {
              observationId,
              contentFingerprint,
            },
          },
          select: { id: true },
        });

      if (existingVersion) {
        versionsAlreadyExisted++;
        continue;
      }

      const latestVersion =
        await tx.financialObservationVersion.findFirst({
          where: { observationId },
          orderBy: { versionNumber: "desc" },
          select: { versionNumber: true },
        });

      await tx.financialObservationVersion.create({
        data: {
          ...data.version,
          observationId,
          versionNumber: (latestVersion?.versionNumber ?? 0) + 1,
          contentFingerprint,
        },
      });
      versionsInserted++;
    }
  });

  return {
    instrumentId: normalizedInstrumentId,
    issuerId,
    received: result.observations.length,
    inserted,
    alreadyExisted,
    versionsInserted,
    versionsAlreadyExisted,
    observationIds: [...observationIds],
  };
}
