import type { Prisma } from "../../../generated/prisma/client.js";
import { canonicalizeDimensions } from "./financial-dimensions.js";

interface MetricDefinitionSeed {
  key: string;
  displayName: string;
  expectedPeriodKind: "INSTANT" | "DURATION";
  valueKind: string;
  canonicalUnit: string | null;
  signConvention: string;
}

interface MetricMappingSeed {
  namespace: string;
  tag: string;
  metricKey: string;
  dimensions?: Record<string, string>;
  mappingPriority?: number;
}

const DEFINITIONS: MetricDefinitionSeed[] = [
  ["revenue", "Revenue", "DURATION", "CURRENCY_AMOUNT"],
  ["grossProfit", "Gross profit", "DURATION", "CURRENCY_AMOUNT"],
  ["operatingIncome", "Operating income", "DURATION", "CURRENCY_AMOUNT"],
  ["netIncome", "Net income", "DURATION", "CURRENCY_AMOUNT"],
  ["eps", "Earnings per share", "DURATION", "CURRENCY_PER_SHARE"],
  ["operatingCashFlow", "Operating cash flow", "DURATION", "CURRENCY_AMOUNT"],
  ["capitalExpenditure", "Capital expenditure", "DURATION", "CURRENCY_AMOUNT"],
  ["cashAndEquivalents", "Cash and equivalents", "INSTANT", "CURRENCY_AMOUNT"],
  ["totalAssets", "Total assets", "INSTANT", "CURRENCY_AMOUNT"],
  ["totalLiabilities", "Total liabilities", "INSTANT", "CURRENCY_AMOUNT"],
  ["totalEquity", "Total equity", "INSTANT", "CURRENCY_AMOUNT"],
  ["currentAssets", "Current assets", "INSTANT", "CURRENCY_AMOUNT"],
  ["currentLiabilities", "Current liabilities", "INSTANT", "CURRENCY_AMOUNT"],
  ["sharesOutstanding", "Shares outstanding", "INSTANT", "SHARE_COUNT"],
  ["debt", "Debt", "INSTANT", "CURRENCY_AMOUNT"],
  ["totalDebt", "Total debt", "INSTANT", "CURRENCY_AMOUNT"],
  ["dividendsPaid", "Dividends paid", "DURATION", "CURRENCY_AMOUNT"],
  ["shareRepurchases", "Share repurchases", "DURATION", "CURRENCY_AMOUNT"],
  ["stockBasedCompensation", "Stock-based compensation", "DURATION", "CURRENCY_AMOUNT"],
  ["researchAndDevelopment", "Research and development", "DURATION", "CURRENCY_AMOUNT"],
  ["interestExpense", "Interest expense", "DURATION", "CURRENCY_AMOUNT"],
  ["ebitda", "EBITDA", "DURATION", "CURRENCY_AMOUNT"],
  ["freeCashFlow", "Free cash flow", "DURATION", "CURRENCY_AMOUNT"],
].map(([key, displayName, expectedPeriodKind, valueKind]) => ({
  key,
  displayName,
  expectedPeriodKind: expectedPeriodKind as "INSTANT" | "DURATION",
  valueKind,
  canonicalUnit: null,
  signConvention: "PRESERVE_REPORTED_SIGN",
}));

const MAPPINGS: MetricMappingSeed[] = [
  { namespace: "us-gaap", tag: "RevenueFromContractWithCustomerExcludingAssessedTax", metricKey: "revenue", mappingPriority: 0 },
  { namespace: "us-gaap", tag: "Revenues", metricKey: "revenue", mappingPriority: 1 },
  { namespace: "us-gaap", tag: "SalesRevenueNet", metricKey: "revenue", mappingPriority: 2 },
  { namespace: "us-gaap", tag: "SalesRevenueGoodsNet", metricKey: "revenue", mappingPriority: 3 },
  { namespace: "ifrs-full", tag: "Revenue", metricKey: "revenue", mappingPriority: 0 },
  { namespace: "us-gaap", tag: "GrossProfit", metricKey: "grossProfit" },
  { namespace: "ifrs-full", tag: "GrossProfit", metricKey: "grossProfit" },
  { namespace: "us-gaap", tag: "OperatingIncomeLoss", metricKey: "operatingIncome" },
  { namespace: "ifrs-full", tag: "OperatingProfitLoss", metricKey: "operatingIncome" },
  { namespace: "us-gaap", tag: "NetIncomeLoss", metricKey: "netIncome", mappingPriority: 0 },
  { namespace: "us-gaap", tag: "ProfitLoss", metricKey: "netIncome", mappingPriority: 1 },
  { namespace: "us-gaap", tag: "NetIncomeLossAttributableToParent", metricKey: "netIncome", mappingPriority: 2 },
  { namespace: "ifrs-full", tag: "ProfitLoss", metricKey: "netIncome" },
  { namespace: "us-gaap", tag: "EarningsPerShareBasic", metricKey: "eps", dimensions: { basis: "basic" } },
  { namespace: "us-gaap", tag: "EarningsPerShareDiluted", metricKey: "eps", dimensions: { basis: "diluted" } },
  { namespace: "ifrs-full", tag: "BasicEarningsLossPerShare", metricKey: "eps", dimensions: { basis: "basic" } },
  { namespace: "ifrs-full", tag: "DilutedEarningsLossPerShare", metricKey: "eps", dimensions: { basis: "diluted" } },
  { namespace: "us-gaap", tag: "NetCashProvidedByUsedInOperatingActivities", metricKey: "operatingCashFlow" },
  { namespace: "ifrs-full", tag: "CashFlowsFromUsedInOperatingActivities", metricKey: "operatingCashFlow" },
  { namespace: "us-gaap", tag: "PaymentsToAcquirePropertyPlantAndEquipment", metricKey: "capitalExpenditure" },
  { namespace: "us-gaap", tag: "CashAndCashEquivalentsAtCarryingValue", metricKey: "cashAndEquivalents" },
  { namespace: "us-gaap", tag: "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents", metricKey: "cashAndEquivalents", mappingPriority: 1 },
  { namespace: "us-gaap", tag: "Assets", metricKey: "totalAssets" },
  { namespace: "us-gaap", tag: "Liabilities", metricKey: "totalLiabilities" },
  { namespace: "us-gaap", tag: "StockholdersEquity", metricKey: "totalEquity", mappingPriority: 0 },
  { namespace: "us-gaap", tag: "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest", metricKey: "totalEquity", mappingPriority: 1 },
  { namespace: "us-gaap", tag: "AssetsCurrent", metricKey: "currentAssets" },
  { namespace: "us-gaap", tag: "LiabilitiesCurrent", metricKey: "currentLiabilities" },
  { namespace: "us-gaap", tag: "EntityCommonStockSharesOutstanding", metricKey: "sharesOutstanding" },
  { namespace: "us-gaap", tag: "ShortTermBorrowings", metricKey: "debt", dimensions: { maturity: "short_term" } },
  { namespace: "us-gaap", tag: "LongTermDebtCurrent", metricKey: "debt", dimensions: { maturity: "current_portion_long_term" } },
  { namespace: "us-gaap", tag: "LongTermDebtNoncurrent", metricKey: "debt", dimensions: { maturity: "long_term" } },
  { namespace: "us-gaap", tag: "LongTermDebtAndFinanceLeaseObligationsCurrent", metricKey: "debt", dimensions: { maturity: "current_portion_long_term" }, mappingPriority: 1 },
  { namespace: "us-gaap", tag: "LongTermDebtAndFinanceLeaseObligationsNoncurrent", metricKey: "debt", dimensions: { maturity: "long_term" }, mappingPriority: 1 },
  { namespace: "us-gaap", tag: "LongTermDebtAndCapitalLeaseObligationsCurrent", metricKey: "debt", dimensions: { maturity: "current_portion_long_term" }, mappingPriority: 2 },
  { namespace: "us-gaap", tag: "LongTermDebtAndCapitalLeaseObligationsNoncurrent", metricKey: "debt", dimensions: { maturity: "long_term" }, mappingPriority: 2 },
  { namespace: "us-gaap", tag: "PaymentsOfDividendsCommonStock", metricKey: "dividendsPaid" },
  { namespace: "us-gaap", tag: "PaymentsOfDividendsPreferredStockAndPreferenceStock", metricKey: "dividendsPaid", dimensions: { class: "preferred" }, mappingPriority: 1 },
  { namespace: "us-gaap", tag: "PaymentsOfDividends", metricKey: "dividendsPaid", mappingPriority: 2 },
  { namespace: "us-gaap", tag: "PaymentsForRepurchaseOfCommonStock", metricKey: "shareRepurchases" },
  { namespace: "us-gaap", tag: "PaymentsForRepurchaseOfEquity", metricKey: "shareRepurchases", mappingPriority: 1 },
  { namespace: "us-gaap", tag: "ShareBasedCompensation", metricKey: "stockBasedCompensation" },
  { namespace: "us-gaap", tag: "ShareBasedPaymentExpense", metricKey: "stockBasedCompensation", mappingPriority: 1 },
  { namespace: "us-gaap", tag: "ResearchAndDevelopmentExpense", metricKey: "researchAndDevelopment" },
  { namespace: "us-gaap", tag: "InterestExpenseNonOperating", metricKey: "interestExpense", mappingPriority: 0 },
  { namespace: "us-gaap", tag: "InterestAndDebtExpense", metricKey: "interestExpense", mappingPriority: 1 },
];

export async function ensureSecMetricCatalog(
  tx: Prisma.TransactionClient,
): Promise<void> {
  for (const definition of DEFINITIONS) {
    await tx.financialMetricDefinition.upsert({
      where: { key: definition.key },
      create: definition,
      update: {
        displayName: definition.displayName,
        expectedPeriodKind: definition.expectedPeriodKind,
        valueKind: definition.valueKind,
        canonicalUnit: definition.canonicalUnit,
        signConvention: definition.signConvention,
      },
    });
  }

  const definitionIds = new Map(
    (
      await tx.financialMetricDefinition.findMany({
        select: { id: true, key: true },
      })
    ).map(({ id, key }) => [key, id]),
  );

  for (const mapping of MAPPINGS) {
    const metricDefinitionId = definitionIds.get(mapping.metricKey);

    if (!metricDefinitionId) {
      throw new Error(
        `Missing financial metric definition: ${mapping.metricKey}`,
      );
    }

    const dimensionsKey = canonicalizeDimensions(mapping.dimensions ?? {});
    const sourceUnit = "*";
    const where = {
      provider_sourceNamespace_sourceMetric_sourceUnit: {
        provider: "SEC_EDGAR",
        sourceNamespace: mapping.namespace,
        sourceMetric: mapping.tag,
        sourceUnit,
      },
    };

    await tx.financialMetricMapping.upsert({
      where,
      create: {
        provider: "SEC_EDGAR",
        sourceNamespace: mapping.namespace,
        sourceMetric: mapping.tag,
        sourceUnit,
        metricDefinitionId,
        dimensionsKey,
        mappingPriority: mapping.mappingPriority ?? 0,
      },
      update: {
        metricDefinitionId,
        dimensionsKey,
        mappingPriority: mapping.mappingPriority ?? 0,
        isActive: true,
      },
    });
  }
}
