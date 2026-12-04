
export interface ObservationKeyInput {
  instrumentId?: string;
  issuerId?: string;
  taxonomy: string;
  tag: string;
  unit: string;
  start: string | null;
  end: string;
  accessionNumber: string | null;
  filed: string | null;
  form: string | null;
  frame?: string | null;
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`));
}

export function createObservationKey(
  observation: ObservationKeyInput,
): string {
  const instrumentId = observation.instrumentId?.trim() ?? "";
  const issuerId = observation.issuerId?.trim() ?? "";
  const taxonomy = observation.taxonomy.trim();
  const tag = observation.tag.trim();
  const unit = observation.unit.trim();
  const end = observation.end.trim();

  if ((!instrumentId && !issuerId) || !taxonomy || !tag || !unit || !end) {
    throw new Error(
      "Instrument, taxonomy, tag, unit, and period end are required.",
    );
  }

  if (!isValidDate(end)) {
    throw new Error("Observation period end must be a valid date.");
  }

  if (observation.start !== null &&
      !isValidDate(observation.start)) {
    throw new Error("Observation period start must be a valid date.");
  }

  const accessionNumber = observation.accessionNumber?.trim() ?? "";
  const filed = observation.filed?.trim() ?? "";
  const form = observation.form?.trim() ?? "";

  let filingIdentity: string[];

  if (accessionNumber) {
    filingIdentity = ["ACCESSION", accessionNumber];
  } else if (filed && isValidDate(filed)) {
    filingIdentity = ["FILING", filed, form];
  } else {
    throw new Error(
      "SEC observation requires an accession number or a valid filing date.",
    );
  }

  const identity = issuerId
    ? ["SEC", "ISSUER", issuerId]
    : ["SEC", instrumentId];

  return JSON.stringify([
    ...identity,
    taxonomy,
    tag,
    unit,
    observation.start ?? "INSTANT",
    end,
    ...filingIdentity,
    observation.frame?.trim() ?? "",
  ]);
}
