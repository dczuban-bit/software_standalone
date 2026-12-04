
import type { SecJsonClient } from "./sec-types.js";
import {
  canonicalizeDecimal,
  decimalToNumber,
} from "../financial/financial-decimal.js";

const SEC_COMPANY_FACTS_BASE_URL =
  "https://data.sec.gov/api/xbrl/companyfacts";

export interface SecFactObservation {
  metric: string;
  taxonomy: string;
  tag: string;
  value: number;
  valueDecimal: string;
  unit: string;
  sourceDimensionsJson: string | null;
  start: string | null;
  end: string;
  fiscalYear: number | null;
  fiscalPeriod: string | null;
  form: string | null;
  filed: string | null;
  accessionNumber: string | null;
}

export interface SecFinancialDataResult {
  cik: string;
  entityName: string;
  source: "SEC_EDGAR";
  retrievedAt: string;
  historyYears: number;
  coverageStartDate: string;
  isComplete: boolean;
  observations: SecFactObservation[];
  unavailableMetrics: string[];
  limitations: string[];
}

interface SecXbrlFact {
  val: number | string;
  start?: string | null;
  end: string;
  fy?: number | null;
  fp?: string | null;
  form?: string | null;
  filed?: string | null;
  accn?: string | null;
}

interface SecXbrlConcept {
  label?: string;
  units?: Record<string, SecXbrlFact[]>;
}

interface SecCompanyFacts {
  cik: number;
  entityName: string;
  facts?: Record<
    string,
    Record<string, SecXbrlConcept>
  > | null;
}

interface MetricDefinition {
  metric: string;
  tags: string[];
}

const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    metric: "revenue",
    tags: [
      "RevenueFromContractWithCustomerExcludingAssessedTax",
      "Revenues",
      "SalesRevenueNet",
      "SalesRevenueGoodsNet",
    ],
  },
  {
    metric: "grossProfit",
    tags: ["GrossProfit"],
  },
  {
    metric: "operatingIncome",
    tags: ["OperatingIncomeLoss", "OperatingProfitLoss"],
  },
  {
    metric: "netIncome",
    tags: [
      "NetIncomeLoss",
      "ProfitLoss",
      "NetIncomeLossAttributableToParent",
    ],
  },
  {
    metric: "eps",
    tags: [
      "EarningsPerShareDiluted",
      "EarningsPerShareBasic",
    ],
  },
  {
    metric: "operatingCashFlow",
    tags: [
      "NetCashProvidedByUsedInOperatingActivities",
      "CashFlowsFromUsedInOperatingActivities",
    ],
  },
  {
    metric: "capitalExpenditure",
    tags: [
      "PaymentsToAcquirePropertyPlantAndEquipment",
    ],
  },
  {
    metric: "cashAndEquivalents",
    tags: [
      "CashAndCashEquivalentsAtCarryingValue",
      "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents",
    ],
  },
  {
    metric: "totalAssets",
    tags: ["Assets"],
  },
  {
    metric: "totalLiabilities",
    tags: ["Liabilities"],
  },
  {
    metric: "totalEquity",
    tags: [
      "StockholdersEquity",
      "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest",
    ],
  },
  {
    metric: "currentAssets",
    tags: ["AssetsCurrent"],
  },
  {
    metric: "currentLiabilities",
    tags: ["LiabilitiesCurrent"],
  },
  {
    metric: "sharesOutstanding",
    tags: [
      "EntityCommonStockSharesOutstanding",
    ],
  },
  {
    metric: "debt",
    tags: [
      "ShortTermBorrowings",
      "LongTermDebtCurrent",
      "LongTermDebtNoncurrent",
      "LongTermDebtAndFinanceLeaseObligationsCurrent",
      "LongTermDebtAndFinanceLeaseObligationsNoncurrent",
      "LongTermDebtAndCapitalLeaseObligationsCurrent",
      "LongTermDebtAndCapitalLeaseObligationsNoncurrent",
    ],
  },
  {
    metric: "totalDebt",
    tags: [],
  },
  {
    metric: "dividendsPaid",
    tags: [
      "PaymentsOfDividendsCommonStock",
      "PaymentsOfDividendsPreferredStockAndPreferenceStock",
      "PaymentsOfDividends",
    ],
  },
  {
    metric: "shareRepurchases",
    tags: [
      "PaymentsForRepurchaseOfCommonStock",
      "PaymentsForRepurchaseOfEquity",
    ],
  },
  {
    metric: "stockBasedCompensation",
    tags: ["ShareBasedCompensation", "ShareBasedPaymentExpense"],
  },
  {
    metric: "ebitda",
    tags: [],
  },
  {
    metric: "freeCashFlow",
    tags: [],
  },
  {
    metric: "researchAndDevelopment",
    tags: ["ResearchAndDevelopmentExpense"],
  },
  {
    metric: "interestExpense",
    tags: [
      "InterestExpenseNonOperating",
      "InterestAndDebtExpense",
    ],
  },
];

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function getCutoffDate(years: number): string {
  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - years);
  return cutoff.toISOString().slice(0, 10);
}

function isSupportedFiling(form?: string | null): boolean {
  if (!form) return true;

  const normalizedForm = form.toUpperCase().replace(/\/A$/, "");

  return new Set([
    "10-K",
    "10-Q",
    "20-F",
    "40-F",
    "6-K",
    "8-K",
  ]).has(normalizedForm);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" &&
    value !== null &&
    !Array.isArray(value);
}

function isValidFact(value: unknown): value is SecXbrlFact {
  if (
    !isRecord(value) ||
    typeof value.end !== "string" ||
    !isValidDate(value.end)
  ) {
    return false;
  }

  if (
    value.fy !== undefined &&
    value.fy !== null &&
    (typeof value.fy !== "number" || !Number.isInteger(value.fy))
  ) {
    return false;
  }

  for (const field of ["fp", "form", "filed", "accn"] as const) {
    const fieldValue = value[field];
    if (
      fieldValue !== undefined &&
      fieldValue !== null &&
      (typeof fieldValue !== "string" || !fieldValue.trim())
    ) {
      return false;
    }
  }

  if (
    typeof value.filed === "string" &&
    !isValidDate(value.filed)
  ) {
    return false;
  }

  if (
    (typeof value.val !== "number" && typeof value.val !== "string") ||
    (typeof value.val === "number" && !Number.isFinite(value.val))
  ) {
    return false;
  }

  if (
    value.start !== undefined &&
    value.start !== null &&
    (
      typeof value.start !== "string" ||
      !isValidDate(value.start) ||
      value.start > value.end
    )
  ) {
    return false;
  }

  try {
    decimalToNumber(canonicalizeDecimal(value.val));
  } catch (error) {
    if (error instanceof Error) return false;
    throw error;
  }

  return true;
}

function isValidCompanyFactsPayload(
  value: unknown,
): value is Record<string, Record<string, SecXbrlConcept>> {
  if (!isRecord(value)) return false;

  const taxonomies = Object.entries(value);
  if (taxonomies.length === 0) return false;

  let hasObservation = false;
  for (const [taxonomy, rawConcepts] of taxonomies) {
    if (!taxonomy.trim() || !isRecord(rawConcepts)) {
      return false;
    }

    for (const [tag, rawConcept] of Object.entries(rawConcepts)) {
      if (
        !tag.trim() ||
        !isRecord(rawConcept) ||
        !isRecord(rawConcept.units)
      ) {
        return false;
      }

      for (const [unit, rawFacts] of Object.entries(rawConcept.units)) {
        if (!unit.trim() || !Array.isArray(rawFacts)) {
          return false;
        }

        for (const rawFact of rawFacts) {
          if (!isValidFact(rawFact)) return false;
          hasObservation = true;
        }
      }
    }
  }

  return hasObservation;
}

export class SecFactsService {
  constructor(private readonly client: SecJsonClient) {}

  async getFinancialData(
    cik: string,
    historyYears = 5
  ): Promise<SecFinancialDataResult> {
    if (!/^\d{10}$/.test(cik)) {
      throw new Error(
        "SEC CIK must contain exactly 10 digits."
      );
    }

    if (
      !Number.isInteger(historyYears) ||
      historyYears < 1 ||
      historyYears > 20
    ) {
      throw new Error(
        "History years must be an integer between 1 and 20."
      );
    }

    const url =
      `${SEC_COMPANY_FACTS_BASE_URL}/CIK${cik}.json`;

    const data =
      await this.client.getJson<SecCompanyFacts>(url);

    const cutoffDate = getCutoffDate(historyYears);
    const rawFacts: unknown = data?.facts;
    const isComplete = isValidCompanyFactsPayload(rawFacts);
    const observations: SecFactObservation[] = [];
    const unavailableMetrics: string[] = [];

    const taxonomies = isComplete
      ? rawFacts
      : {};

    for (const definition of METRIC_DEFINITIONS) {
      const candidates: Array<{
        priority: number;
        observation: SecFactObservation;
      }> = [];

      for (const [taxonomy, concepts] of Object.entries(
        taxonomies
      )) {
        if (
          taxonomy !== "us-gaap" &&
          taxonomy !== "ifrs-full"
        ) {
          continue;
        }

        for (
          let priority = 0;
          priority < definition.tags.length;
          priority++
        ) {
          const tag = definition.tags[priority];
          const concept = concepts[tag];

          if (!concept?.units) continue;

          for (const [unit, facts] of Object.entries(
            concept.units
          )) {
            for (const fact of facts) {
              if (
                !isValidDate(fact.end) ||
                fact.end < cutoffDate ||
                !isSupportedFiling(fact.form)
              ) {
                continue;
              }

              if (
                fact.start &&
                !isValidDate(fact.start)
              ) {
                continue;
              }

              const valueDecimal = canonicalizeDecimal(fact.val);

              candidates.push({
                priority,
                observation: {
                  metric: definition.metric,
                  taxonomy,
                  tag,
                  value: decimalToNumber(valueDecimal),
                  valueDecimal,
                  unit,
                  sourceDimensionsJson: null,
                  start: fact.start ?? null,
                  end: fact.end,
                  fiscalYear: fact.fy ?? null,
                  fiscalPeriod: fact.fp ?? null,
                  form: fact.form ?? null,
                  filed: fact.filed ?? null,
                  accessionNumber: fact.accn ?? null,
                },
              });
            }
          }
        }
      }

      // Prefer the first configured tag when several
      // equivalent SEC concepts exist for the same period.
      candidates.sort((a, b) => {
        if (a.priority !== b.priority) {
          return a.priority - b.priority;
        }

        return (
          (b.observation.filed ?? "").localeCompare(
            a.observation.filed ?? ""
          )
        );
      });

      const uniqueFacts = new Map<string, SecFactObservation>();

      for (const candidate of candidates) {
        const observation = candidate.observation;

        const identity = JSON.stringify([
          observation.taxonomy,
          observation.tag,
          observation.unit,
          observation.start,
          observation.end,
          observation.accessionNumber,
          observation.filed,
          observation.form,
          observation.valueDecimal,
        ]);

        if (!uniqueFacts.has(identity)) {
          uniqueFacts.set(identity, observation);
        }
      }

      if (uniqueFacts.size === 0) {
        unavailableMetrics.push(definition.metric);
      } else {
        observations.push(...uniqueFacts.values());
      }
    }

    observations.sort((a, b) => {
      const dateComparison = a.end.localeCompare(b.end);

      if (dateComparison !== 0) return dateComparison;

      return a.metric.localeCompare(b.metric);
    });

    return {
      cik,
      entityName: data.entityName,
      source: "SEC_EDGAR",
      retrievedAt: new Date().toISOString(),
      historyYears,
      coverageStartDate: cutoffDate,
      isComplete,
      observations,
      unavailableMetrics,
      limitations: [
        ...(
          isComplete
            ? []
            : [
              "SEC Company Facts payload is missing or structurally invalid; this import is non-authoritative and existing normalized selections are retained.",
            ]
        ),
        "Only standard us-gaap and ifrs-full taxonomy facts are collected.",
        "Company-specific custom XBRL concepts are not included.",
        "Reported decimal values are retained as exact canonical decimal strings.",
        "Company Facts does not expose all provider-specific dimensional contexts.",
        "Duration facts may represent year-to-date periods rather than standalone quarters.",
        "Period normalization and source selection are applied after raw persistence.",
        "EBITDA and free cash flow are not currently collected or calculated.",
        "Total debt is not currently collected as a directly disclosed total; short-term and long-term components are not aggregated.",
      ],
    };
  }
}
