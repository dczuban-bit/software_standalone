
import type { SecJsonClient } from "./sec-types.js";

const SEC_COMPANY_FACTS_BASE_URL =
  "https://data.sec.gov/api/xbrl/companyfacts";

export interface SecFactObservation {
  metric: string;
  taxonomy: string;
  tag: string;
  value: number;
  unit: string;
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
  observations: SecFactObservation[];
  unavailableMetrics: string[];
  limitations: string[];
}

interface SecXbrlFact {
  val: number;
  start?: string;
  end: string;
  fy?: number;
  fp?: string;
  form?: string;
  filed?: string;
  accn?: string;
}

interface SecXbrlConcept {
  label?: string;
  units?: Record<string, SecXbrlFact[]>;
}

interface SecCompanyFacts {
  cik: number;
  entityName: string;
  facts: Record<
    string,
    Record<string, SecXbrlConcept>
  >;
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
    metric: "costOfRevenue",
    tags: [
      "CostOfRevenue",
      "CostOfGoodsAndServicesSold",
      "CostOfGoodsSold",
    ],
  },
  {
    metric: "grossProfit",
    tags: ["GrossProfit"],
  },
  {
    metric: "researchAndDevelopment",
    tags: ["ResearchAndDevelopmentExpense"],
  },
  {
    metric: "sellingGeneralAdministrative",
    tags: ["SellingGeneralAndAdministrativeExpense"],
  },
  {
    metric: "operatingIncome",
    tags: ["OperatingIncomeLoss"],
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
    metric: "interestExpense",
    tags: ["InterestExpenseNonOperating", "InterestAndDebtExpense"],
  },
  {
    metric: "depreciationAmortization",
    tags: [
      "DepreciationDepletionAndAmortization",
      "DepreciationAmortizationAndAccretionNet",
    ],
  },
  {
    metric: "earningsPerShare",
    tags: [
      "EarningsPerShareDiluted",
      "EarningsPerShareBasic",
    ],
  },
  {
    metric: "operatingCashFlow",
    tags: [
      "NetCashProvidedByUsedInOperatingActivities",
    ],
  },
  {
    metric: "capitalExpenditure",
    tags: [
      "PaymentsToAcquirePropertyPlantAndEquipment",
    ],
  },
  {
    metric: "dividendsPaid",
    tags: [
      "PaymentsOfDividendsCommonStock",
      "PaymentsOfDividends",
      "PaymentsOfDividendsPreferredStockAndPreferenceStock",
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
    tags: ["ShareBasedCompensation"],
  },
  {
    metric: "cashAndEquivalents",
    tags: [
      "CashAndCashEquivalentsAtCarryingValue",
      "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents",
    ],
  },
  {
    metric: "shortTermDebt",
    tags: [
      "ShortTermBorrowings",
      "ShortTermDebtCurrent",
      "LongTermDebtCurrent",
    ],
  },
  {
    metric: "longTermDebt",
    tags: [
      "LongTermDebtNoncurrent",
      "LongTermDebt",
      "LongTermDebtAndCapitalLeaseObligations",
      "LongTermDebtAndFinanceLeaseObligations",
    ],
  },
  {
    metric: "accountsReceivable",
    tags: ["AccountsReceivableNetCurrent", "AccountsReceivableNet"],
  },
  {
    metric: "inventory",
    tags: ["InventoryNet"],
  },
  {
    metric: "accountsPayable",
    tags: ["AccountsPayableCurrent"],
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
      "EntityCommonStockSharesOutstanding"
    ],
  },
];

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value));
}

function getCutoffDate(years: number): string {
  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - years);
  return cutoff.toISOString().slice(0, 10);
}

function getFactPeriodKey(
  fact: SecFactObservation,
  unit: string
): string {
  return [
    unit,
    fact.start ?? "INSTANT",
    fact.end,
  ].join("|");
}

function isSupportedFiling(form?: string): boolean {
  if (!form) return true;

  return [
    "10-K",
    "10-Q",
    "20-F",
    "40-F",
    "6-K",
    "8-K",
  ].includes(form);
}

export class SecFactsService {
  private readonly client: SecJsonClient;

  constructor(client: SecJsonClient) {
    this.client = client;
  }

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
    const observations: SecFactObservation[] = [];
    const unavailableMetrics: string[] = [];

    const taxonomies = data.facts ?? {};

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
                typeof fact.val !== "number" ||
                !Number.isFinite(fact.val) ||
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

              candidates.push({
                priority,
                observation: {
                  metric: definition.metric,
                  taxonomy,
                  tag,
                  value: fact.val,
                  unit,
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
                observation.value,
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
      observations,
      unavailableMetrics,
      limitations: [
        "Only SEC companyfacts standard us-gaap and ifrs-full taxonomy facts are collected.",
        "Company-specific custom XBRL concepts are not exposed by the companyfacts endpoint and are not included; retrieving them requires parsing individual filings.",
        "Reported values retain their original units and currencies.",
        "Duration facts may represent year-to-date periods rather than standalone quarters.",
        "Quarterly normalization and annual-versus-quarterly reconciliation are not yet applied.",
        "Derived metrics such as free cash flow are not calculated by this collector.",
      ],
    };
  }
}
