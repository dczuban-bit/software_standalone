
import { prisma } from "../lib/prisma.js";

export type CurrencyIssueSeverity = "ERROR" | "REVIEW";

export interface CurrencyIssue {
  severity: CurrencyIssueSeverity;
  code: string;
  message: string;
}

export interface CurrencyReviewItem {
  id: string;
  symbol: string;
  name: string;
  exchange: string | null;
  currency: string | null;
  isCdr: boolean;
  issues: CurrencyIssue[];
}

export interface CurrencyReviewReport {
  totalInstruments: number;
  instrumentsWithIssues: number;
  errorCount: number;
  reviewCount: number;
  items: CurrencyReviewItem[];
}

interface CurrencyReviewInput {
  id: string;
  symbol: string;
  name: string;
  exchange: string | null;
  currency: string | null;
  isCdr: boolean;
}

export function inspectInstrumentCurrency(
  instrument: CurrencyReviewInput,
): CurrencyIssue[] {
  const issues: CurrencyIssue[] = [];

  const exchange = instrument.exchange?.trim().toUpperCase() ?? "";
  const currency = instrument.currency?.trim().toUpperCase() ?? "";
  const symbol = instrument.symbol.trim().toUpperCase();

  if (!currency) {
    issues.push({
      severity: "ERROR",
      code: "MISSING_CURRENCY",
      message: "Currency is missing.",
    });

    return issues;
  }

  if (!/^[A-Z]{3}$/.test(currency)) {
    issues.push({
      severity: "ERROR",
      code: "INVALID_CURRENCY",
      message: `Invalid currency code: ${currency}.`,
    });

    return issues;
  }

  if (instrument.isCdr && currency !== "CAD") {
    issues.push({
      severity: "ERROR",
      code: "CDR_NOT_CAD",
      message: "CDR instruments must use CAD.",
    });
  }

  if (
    (exchange === "NYSE" || exchange === "NASDAQ") &&
    currency !== "USD"
  ) {
    issues.push({
      severity: "ERROR",
      code: "US_EXCHANGE_NOT_USD",
      message: `${exchange} instruments are expected to use USD.`,
    });
  }

  if (exchange === "TSX" && symbol.endsWith(".U") && currency !== "USD") {
    issues.push({
      severity: "ERROR",
      code: "TSX_U_NOT_USD",
      message: "TSX .U instruments are expected to use USD.",
    });
  }

  if (
    exchange === "TSX" &&
    !symbol.endsWith(".U") &&
    currency === "USD" &&
    !instrument.isCdr
  ) {
    issues.push({
      severity: "REVIEW",
      code: "TSX_USD_REVIEW",
      message:
        "TSX instrument uses USD. Verify its trading currency manually.",
    });
  }

  return issues;
}

export async function getCurrencyReviewReport(): Promise<CurrencyReviewReport> {
  const instruments = await prisma.instrument.findMany({
    orderBy: [
      { exchange: "asc" },
      { symbol: "asc" },
    ],
    select: {
      id: true,
      symbol: true,
      name: true,
      exchange: true,
      currency: true,
      isCdr: true,
    },
  });

  const items: CurrencyReviewItem[] = instruments
    .map((instrument) => ({
      ...instrument,
      issues: inspectInstrumentCurrency(instrument),
    }))
    .filter((instrument) => instrument.issues.length > 0);

  const errorCount = items.reduce(
    (total, item) =>
      total + item.issues.filter((issue) => issue.severity === "ERROR").length,
    0,
  );

  const reviewCount = items.reduce(
    (total, item) =>
      total + item.issues.filter((issue) => issue.severity === "REVIEW").length,
    0,
  );

  return {
    totalInstruments: instruments.length,
    instrumentsWithIssues: items.length,
    errorCount,
    reviewCount,
    items,
  };
}
