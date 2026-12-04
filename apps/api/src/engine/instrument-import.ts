import { prisma } from "../lib/prisma.js";

export type InstrumentType = "STOCK" | "ETF";

export interface InstrumentImportRow {
  symbol: string;
  name: string;
  instrumentType: InstrumentType;
  exchange?: string;
  currency?: string;
  shareClass?: string;
  isCdr?: boolean;
  basketType: InstrumentType;
  assignedSector?: string;
  assignedSubsector?: string;
  allocationGroup?: string;
  minimumWeight?: number;
  maximumWeight?: number;
}

export interface BasketImportInput {
  basketName: string;
  version: number;
  effectiveFrom?: Date;
  notes?: string;
  rows: InstrumentImportRow[];
}

export interface ImportResult {
  basketVersionId: string;
  basketName: string;
  version: number;
  importedInstruments: number;
  existingInstruments: number;
  memberships: number;
}

function normalizeExchange(exchange?: string): string | null {
  return exchange?.trim().toUpperCase() || null;
}

export function resolveCurrency(row: InstrumentImportRow): string {
  const symbol = row.symbol.trim().toUpperCase();
  const exchange = normalizeExchange(row.exchange);
  const explicitCurrency = row.currency?.trim().toUpperCase();

  if (row.isCdr) {
    if (explicitCurrency && explicitCurrency !== "CAD") {
      throw new Error(`${symbol}: CDR instruments must use CAD currency.`);
    }
    return "CAD";
  }

  if (explicitCurrency) {
    if (!/^[A-Z]{3}$/.test(explicitCurrency)) {
      throw new Error(
        `${symbol}: invalid currency "${explicitCurrency}". Use a three-letter currency code.`,
      );
    }
    return explicitCurrency;
  }

  if (exchange === "NYSE" || exchange === "NASDAQ") return "USD";
  if (exchange === "TSX") return symbol.endsWith(".U") ? "USD" : "CAD";

  throw new Error(
    `${symbol}: currency could not be determined for exchange "${exchange ?? "unknown"}". Supply currency explicitly.`,
  );
}

function validateRows(rows: InstrumentImportRow[]): void {
  if (rows.length === 0) {
    throw new Error("Import must contain at least one instrument.");
  }

  const seen = new Set<string>();

  for (const [index, row] of rows.entries()) {
    const line = index + 1;

    if (!row.symbol.trim() || !row.name.trim()) {
      throw new Error(`Row ${line}: symbol and name are required.`);
    }
    if (!["STOCK", "ETF"].includes(row.instrumentType)) {
      throw new Error(`Row ${line}: invalid instrument type.`);
    }
    if (!["STOCK", "ETF"].includes(row.basketType)) {
      throw new Error(`Row ${line}: invalid basket type.`);
    }
    if (row.instrumentType !== row.basketType) {
      throw new Error(`Row ${line}: instrument type must match basket type.`);
    }
    if (
      row.minimumWeight != null &&
      (!Number.isFinite(row.minimumWeight) || row.minimumWeight < 0)
    ) {
      throw new Error(`Row ${line}: invalid minimum weight.`);
    }
    if (
      row.maximumWeight != null &&
      (!Number.isFinite(row.maximumWeight) || row.maximumWeight < 0)
    ) {
      throw new Error(`Row ${line}: invalid maximum weight.`);
    }
    if (
      row.minimumWeight != null &&
      row.maximumWeight != null &&
      row.minimumWeight > row.maximumWeight
    ) {
      throw new Error(`Row ${line}: minimum weight exceeds maximum weight.`);
    }

    const key = `${row.symbol.trim().toUpperCase()}|${normalizeExchange(row.exchange) ?? ""}`;
    if (seen.has(key)) throw new Error(`Row ${line}: duplicate instrument ${key}.`);
    seen.add(key);
  }
}

export async function importBasket(
  input: BasketImportInput,
): Promise<ImportResult> {
  if (!input.basketName.trim()) throw new Error("Basket name is required.");
  if (!Number.isInteger(input.version) || input.version < 1) {
    throw new Error("Basket version must be a positive integer.");
  }

  validateRows(input.rows);

  const resolvedRows = input.rows.map((row) => ({
    ...row,
    symbol: row.symbol.trim().toUpperCase(),
    name: row.name.trim(),
    exchange: normalizeExchange(row.exchange) ?? undefined,
    currency: resolveCurrency(row),
    shareClass: row.shareClass?.trim() || undefined,
    isCdr: row.isCdr ?? false,
  }));

  return prisma.$transaction(async (tx) => {
    const basketName = input.basketName.trim();
    const existingVersion = await tx.basketVersion.findUnique({
      where: { name_version: { name: basketName, version: input.version } },
    });

    if (existingVersion) {
      throw new Error(
        `Basket ${basketName} version ${input.version} already exists.`,
      );
    }

    const basket = await tx.basketVersion.create({
      data: {
        name: basketName,
        version: input.version,
        status: "DRAFT",
        effectiveFrom: input.effectiveFrom,
        notes: input.notes,
      },
    });

    let importedInstruments = 0;
    let existingInstruments = 0;

    for (const row of resolvedRows) {
      const exchange = row.exchange ?? null;
      let instrument = await tx.instrument.findFirst({
        where: { symbol: row.symbol, exchange },
      });

      if (instrument) {
        if (
          instrument.instrumentType !== row.instrumentType ||
          instrument.currency !== row.currency ||
          instrument.shareClass !== (row.shareClass ?? null) ||
          instrument.isCdr !== row.isCdr
        ) {
          throw new Error(
            `Existing instrument ${row.symbol} has conflicting instrument details. ` +
              `Stored currency: ${instrument.currency ?? "missing"}; ` +
              `import currency: ${row.currency}.`,
          );
        }
        existingInstruments++;
      } else {
        instrument = await tx.instrument.create({
          data: {
            symbol: row.symbol,
            name: row.name,
            instrumentType: row.instrumentType,
            exchange,
            currency: row.currency,
            shareClass: row.shareClass ?? null,
            isCdr: row.isCdr,
          },
        });
        importedInstruments++;
      }

      await tx.basketMembership.create({
        data: {
          basketVersionId: basket.id,
          instrumentId: instrument.id,
          basketType: row.basketType,
          assignedSector: row.assignedSector,
          assignedSubsector: row.assignedSubsector,
          allocationGroup: row.allocationGroup,
          minimumWeight: row.minimumWeight,
          maximumWeight: row.maximumWeight,
          // Import is not authorization. Each membership requires explicit review.
          isAuthorized: false,
        },
      });
    }

    return {
      basketVersionId: basket.id,
      basketName: basket.name,
      version: basket.version,
      importedInstruments,
      existingInstruments,
      memberships: resolvedRows.length,
    };
  });
}
