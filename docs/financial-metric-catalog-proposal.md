# SPDE Financial Metric Catalog and Data Coverage Proposal

**Status:** Proposal for review; no catalog, mapping, code, schema, or database changes are made by this document.

**Audit basis:** Repository source and project documentation inspected on December 3, 2026.

## 1. Executive summary

SPDE already has the right architectural foundation for provider-independent financial data: issuer-level `FinancialPeriod`, a canonical metric definition, provider mappings, dimension-aware normalized metric identities, immutable revisions, and source links. Keep that architecture.

The current catalog is not yet a complete definition of SPDE's financial needs. The runtime defaults define 23 keys, but they mostly identify a display name, period kind, value kind, and a sign-preservation rule. Every default has a null canonical unit. Several keys have no SEC concept mapping, and the SEC extraction list is maintained separately from the mapping seed. The current definitions do not specify metric semantics, canonical dimensions, formulas, required operands, coverage expectations, or history requirements.

The proposed catalog separates:

1. **Reported statement facts** from **derived measures**.
2. **Metric identity** from provider-specific concepts and source dimensions.
3. **Currency denomination** from physical unit (for example, USD amounts versus shares).
4. **Similar-looking but non-equivalent accounting concepts**, such as parent-attributable versus consolidated earnings, restricted versus unrestricted cash, and borrowings versus lease liabilities.

The catalog below is intentionally broader than SEC Company Facts. Its availability classifications are planning estimates, not issuer-level coverage guarantees or approval to add mappings. No new SEC concept mapping is proposed as an implementation change.

Important open decisions before mapping expansion include sign normalization, consolidation and attribution scope, lease treatment in debt, exact EBITDA/ROIC definitions, treatment of non-GAAP adjusted EBITDA, financial-period support for trailing-twelve-month inputs, and whether market/valuation inputs belong in this issuer financial catalog.

## 2. Audit of the existing implementation

### 2.1 Architecture and schema

The existing models are in [schema.prisma](../apps/api/prisma/schema.prisma):

- `FinancialPeriod` is issuer-level and represents either an `INSTANT` measurement date or a `DURATION` period. Duration periods have annual/quarterly classifications.
- The model is named `FinancialMetricDefinition`, as expected.
- The provider mapping model is currently named `FinancialMetricMapping` (rather than `ProviderMetricMapping`); it is associated with a provider, namespace, source concept and source unit.
- The schema/catalog are provider-independent in shape, but the current normalizer service calls `ensureSecMetricCatalog` and filters mappings to `SEC_EDGAR`; the ingestion/normalization implementation is still SEC-specific.
- `NormalizedFinancialMetric` identity includes reporting period, definition and canonical `dimensionsKey`.
- `NormalizedFinancialMetricRevision` stores the exact decimal string, unit, optional currency, reported/derived origin, derivation metadata and source fingerprint.
- `FinancialMetricSource` records the observation versions used by each revision.
- The legacy `FinancialRecord` remains separate and unchanged. It has nullable float columns for some of the same measures (including EBITDA, FCF and total debt); those compatibility fields are not proof that the normalized pipeline currently supplies them.

The existing shape can represent the proposed dimensions, values, currencies and provenance; this proposal does not identify a schema change as a prerequisite. However, the current catalog-definition fields are too sparse to express the full catalog policy. In particular, the schema has no definition text, formula/source requirements, history relevance, essentiality, or coverage metadata. `expectedPeriodKind`, `valueKind` and related catalog fields are strings rather than constrained enums. A later implementation decision must determine whether policy metadata belongs in version-controlled application definitions or requires an additive schema change. Do not start that schema work before the catalog semantics are approved.

### 2.2 Existing default metric definitions

The defaults are declared in [financial-catalog.ts](../apps/api/src/providers/financial/financial-catalog.ts). `canonicalUnit` is `null` for every seeded definition, and `signConvention` is `PRESERVE_REPORTED_SIGN`.

| Existing key | Display name | Expected period | Value kind |
|---|---|---|---|
| `revenue` | Revenue | DURATION | CURRENCY_AMOUNT |
| `grossProfit` | Gross profit | DURATION | CURRENCY_AMOUNT |
| `operatingIncome` | Operating income | DURATION | CURRENCY_AMOUNT |
| `netIncome` | Net income | DURATION | CURRENCY_AMOUNT |
| `eps` | Earnings per share | DURATION | CURRENCY_PER_SHARE |
| `operatingCashFlow` | Operating cash flow | DURATION | CURRENCY_AMOUNT |
| `capitalExpenditure` | Capital expenditure | DURATION | CURRENCY_AMOUNT |
| `cashAndEquivalents` | Cash and equivalents | INSTANT | CURRENCY_AMOUNT |
| `totalAssets` | Total assets | INSTANT | CURRENCY_AMOUNT |
| `totalLiabilities` | Total liabilities | INSTANT | CURRENCY_AMOUNT |
| `totalEquity` | Total equity | INSTANT | CURRENCY_AMOUNT |
| `currentAssets` | Current assets | INSTANT | CURRENCY_AMOUNT |
| `currentLiabilities` | Current liabilities | INSTANT | CURRENCY_AMOUNT |
| `sharesOutstanding` | Shares outstanding | INSTANT | SHARE_COUNT |
| `debt` | Debt | INSTANT | CURRENCY_AMOUNT |
| `totalDebt` | Total debt | INSTANT | CURRENCY_AMOUNT |
| `dividendsPaid` | Dividends paid | DURATION | CURRENCY_AMOUNT |
| `shareRepurchases` | Share repurchases | DURATION | CURRENCY_AMOUNT |
| `stockBasedCompensation` | Stock-based compensation | DURATION | CURRENCY_AMOUNT |
| `researchAndDevelopment` | Research and development | DURATION | CURRENCY_AMOUNT |
| `interestExpense` | Interest expense | DURATION | CURRENCY_AMOUNT |
| `ebitda` | EBITDA | DURATION | CURRENCY_AMOUNT |
| `freeCashFlow` | Free cash flow | DURATION | CURRENCY_AMOUNT |

These are catalog seeds, not proof that all metrics are currently available or that every definition is semantically complete. In particular, `totalDebt`, `ebitda`, and `freeCashFlow` have definitions but no SEC concept tags in the current adapter/mapping seed. Although `signConvention` is stored and passed to the normalizer, the current normalization logic does not apply it; seeded definitions preserve the reported sign.

Although the project status describes the catalog as covering a broader SPDE metric set, the current runtime defaults are the 23 definitions listed above. The source seed is authoritative for what normalization currently ensures.

### 2.3 Existing SEC extraction and mappings

[sec-facts-service.ts](../apps/api/src/providers/sec/sec-facts-service.ts) contains a separate `METRIC_DEFINITIONS` list. It scans only `us-gaap` and `ifrs-full`, filters supported filings and observations, preserves the exact decimal text, and emits unavailable metric names. It sets `sourceDimensionsJson` to `null`; Company Facts therefore does not currently provide the provider dimensions needed for segment-level normalization.

The current extraction/mapping seed covers the following exact concepts. This inventory reports existing configuration only; it is not a recommendation to treat all concepts in one row as interchangeable.

| Canonical key | Existing `us-gaap` mappings | Existing `ifrs-full` mappings | Audit note |
|---|---|---|---|
| `revenue` | `RevenueFromContractWithCustomerExcludingAssessedTax`, `Revenues`, `SalesRevenueNet`, `SalesRevenueGoodsNet` | `Revenue` | Candidate concepts have configured priorities. A mapping still needs filing-context and scope validation. |
| `grossProfit` | `GrossProfit` | `GrossProfit` | A reported subtotal; not universal in statement presentation. |
| `operatingIncome` | `OperatingIncomeLoss` | `OperatingProfitLoss` | Do not assume every IFRS operating-profit concept has the same scope as US-GAAP operating income. |
| `netIncome` | `NetIncomeLoss`, `ProfitLoss`, `NetIncomeLossAttributableToParent` | `ProfitLoss` | Parent-attributable and total consolidated profit can differ. The current common key does not encode attribution scope. |
| `eps` | `EarningsPerShareBasic` (`basis=basic`), `EarningsPerShareDiluted` (`basis=diluted`) | `BasicEarningsLossPerShare` (`basis=basic`), `DilutedEarningsLossPerShare` (`basis=diluted`) | Basic and diluted are correctly kept dimensionally distinct. |
| `operatingCashFlow` | `NetCashProvidedByUsedInOperatingActivities` | `CashFlowsFromUsedInOperatingActivities` | Classification can differ with cash-flow presentation and source context. |
| `capitalExpenditure` | `PaymentsToAcquirePropertyPlantAndEquipment` | None | Current mapping has no IFRS counterpart. Other investing outflows must not be assumed to be PP&E capex. |
| `cashAndEquivalents` | `CashAndCashEquivalentsAtCarryingValue`, `CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents` | None | Restricted and unrestricted cash can be conflated by the current common identity. |
| `totalAssets` | `Assets` | None | No IFRS mapping is currently configured. |
| `totalLiabilities` | `Liabilities` | None | No IFRS mapping is currently configured. |
| `totalEquity` | `StockholdersEquity`, `StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest` | None | Parent equity and equity including NCI must not be treated as identical without scope review. |
| `currentAssets` | `AssetsCurrent` | None | No IFRS mapping is currently configured. |
| `currentLiabilities` | `LiabilitiesCurrent` | None | No IFRS mapping is currently configured. |
| `sharesOutstanding` | `EntityCommonStockSharesOutstanding` | None | An instant issuer fact; class and date matter. |
| `debt` | `ShortTermBorrowings`, `LongTermDebtCurrent`, `LongTermDebtNoncurrent`, `LongTermDebtAndFinanceLeaseObligationsCurrent`, `LongTermDebtAndFinanceLeaseObligationsNoncurrent`, `LongTermDebtAndCapitalLeaseObligationsCurrent`, `LongTermDebtAndCapitalLeaseObligationsNoncurrent` | None | Mappings use maturity dimensions, but do not distinguish borrowings from lease obligations. |
| `dividendsPaid` | `PaymentsOfDividendsCommonStock`, `PaymentsOfDividendsPreferredStockAndPreferenceStock` (`class=preferred`), `PaymentsOfDividends` | None | Generic and class-specific tags can overlap; configured priorities are not a substitute for confirming the statement context. |
| `shareRepurchases` | `PaymentsForRepurchaseOfCommonStock`, `PaymentsForRepurchaseOfEquity` | None | Reported outflow scope and class need review. |
| `stockBasedCompensation` | `ShareBasedCompensation`, `ShareBasedPaymentExpense` | None | Similar labels may reflect cash-flow add-back versus recognized compensation expense; validate before treating as one measure. |
| `researchAndDevelopment` | `ResearchAndDevelopmentExpense` | None | Current adapter does not provide equivalent IFRS coverage. |
| `interestExpense` | `InterestExpenseNonOperating`, `InterestAndDebtExpense` | None | These concepts may differ in included finance costs and presentation. |
| `totalDebt`, `ebitda`, `freeCashFlow` | None | None | The definitions are currently returned as unavailable; they are not currently derived by the adapter. |

The extraction list and mapping seed duplicate source-concept knowledge in separate code locations. The runtime seed uses insert-if-missing upserts, preserving configured entries; this is desirable for configuration safety, but it means source changes need controlled catalog operations and drift checks rather than silent reset behavior.

### 2.4 Period normalization and derivation

The persisted path is [financial-normalizer.ts](../apps/api/src/providers/financial/financial-normalizer.ts), called by [financial-normalization-service.ts](../apps/api/src/providers/financial/financial-normalization-service.ts). It:

- Checks source units against the configured value kind and does not perform currency/unit conversion.
- Uses the metric definition's expected period kind to reject instant/duration mismatches.
- Classifies annual and quarterly durations using SEC fiscal labels and date spans; keeps instant facts at their measurement date.
- Derives cumulative standalone quarters only for `CURRENCY_AMOUNT` values, matching issuer, provider, namespace, source tag, definition, dimensions, unit, currency, fiscal year and fiscal-year start. It uses exact decimal subtraction and retains both source links.
- Does not derive a quarter for non-additive cumulative metrics such as EPS.
- Keeps annual values distinct from standalone quarters and records derived origin/formula metadata.

The separate [sec-quarter-normalizer.ts](../apps/api/src/providers/sec/sec-quarter-normalizer.ts) has its own preview-oriented API and tests, but repository search found no production call site for it. It should not be treated as the persisted normalization implementation. It uses JavaScript numeric subtraction and does not itself enforce the catalog's additive-value-kind check; any future reuse should be reviewed separately.

### 2.5 Existing SPDE assessment criteria and history requirements

[seed.ts](../apps/api/src/seed.ts) and [SPDE-PROJECT-STATUS.md](./SPDE-PROJECT-STATUS.md) define broad Fundamental & Quantitative criteria:

- Revenue (17%), Earnings (17%), Cash Flow (17%), Valuation (17%), Debt (12%), Capital Efficiency (10%), Shareholder (6%), Dividends (4%).
- Descriptions specifically mention revenue/earnings growth, operating and free cash flow, debt/liquidity, ROIC, dilution, repurchases and dividend sustainability.
- The project targets five complete fiscal years and up to 20 quarters; minimum acceptable history is three years, with four also acceptable. Missing data is excluded and disclosed, never treated as zero.
- Criteria weights, scoring, category methodology and confidence rules are established separately. This proposal does not define or change scores, thresholds or scoring formulas.

Assessment criteria are not currently wired to the normalized metrics; callers provide criterion evidence. Revenue-growth rates, margins, leverage ratios, return metrics, valuation calculations and history adequacy remain future calculation/evidence work. The separate Forecast & Expectations category also refers to forward revenue/earnings/cash-flow expectations; those are not SEC historical Company Facts.

The schema also contains `ForecastRecord` and `ValuationAnalysis` models. Their existence does not establish that forward-estimate or valuation acquisition/calculation is implemented. Keep forecast vintages and market-time inputs distinct from issuer-reported financial periods unless an explicit architecture decision says otherwise.

## 3. Catalog conventions proposed for review

### 3.1 Stable keys and value kinds

Retain existing keys when their meaning can be made precise. Use stable lower-camel-case keys in the existing `FinancialMetricDefinition` catalog; do not create a second financial metric model.

Recommended value kinds and unit semantics:

| Value kind | Canonical unit | Storage/display rule |
|---|---|---|
| `CURRENCY_AMOUNT` | Exact source unit (for example, `USD`) under the current implementation | Keep denomination as the revision's ISO currency; do not imply FX normalization. `valueKind` represents the general amount semantics. |
| `CURRENCY_PER_SHARE` | Exact source unit (for example, `USD/shares`) | Keep currency and share denominator explicit. |
| `SHARE_COUNT` | `shares` | Preserve share class and measurement/weighted-average basis where applicable. |
| `RATIO` (proposed) | Dimensionless `1` | Store fraction (for example, 0.125); display as 12.5% where appropriate. This value kind/unit is not currently supported by the normalizer. |
| `COUNT` (proposed) | A defined count unit | Use only for discrete count measures with a defined unit; not currently supported by the normalizer. |
| `DAYS` (proposed) | `days` | Use only for duration measures such as receivable days if later approved; not currently supported by the normalizer. |

Important implementation constraint: the current normalizer treats non-null `canonicalUnit` as an exact expected source-unit string and rejects a different `unit`; it does not treat `canonicalUnit` as an abstract semantic unit. The current `unitMatchesValueKind` also accepts only `CURRENCY_AMOUNT`, `CURRENCY_PER_SHARE` and `SHARE_COUNT`. Therefore do not seed abstract values such as `currency_amount` or `ratio` into the existing field without an approved code change. Keep source unit and currency explicit; a USD amount and a CAD amount remain incomparable until an explicit, dated FX conversion policy exists.

The `currency_amount`, `currency_per_share` and `ratio` labels in the catalog tables below are proposed semantic units for catalog review, not values to seed into today's `canonicalUnit` field. Until the field's contract is deliberately changed, denomination-specific source `unit`, `currency`, and `valueKind` remain the usable runtime data.

### 3.2 Period and dimension rules

- `INSTANT` describes a value at a measurement date. It has no annual/quarterly duration type.
- `DURATION` describes a flow or performance over start/end dates; annual and standalone quarterly are meaningful where noted.
- Use `{}` only when the metric has no applicable dimension or the provider's source context is genuinely unclassified. Never use an empty key to conceal a known basis, scope, maturity or share class.
- Proposed dimension vocabulary includes `basis` (`basic`/`diluted`), `scope` (`consolidated`/`segment`), `segment`, `maturity`, `financing_type` (`borrowings`/`lease_liabilities`), `class` (`common`/`preferred`) and, where required, attribution or classification.
- Do not combine different dimension values. Provider context remains in `sourceDimensionsJson`; canonical `dimensionsKey` records only the approved SPDE interpretation. If source context cannot be mapped, retain the source and report the normalized metric as unavailable/ambiguous.
- Revenue growth needs a `comparison` dimension such as `year_over_year` or `quarter_over_quarter`; otherwise two growth definitions could collide for the same reporting period.
- A point-in-time leverage ratio that uses trailing-twelve-month EBITDA should be identified as an `INSTANT` ratio at its balance-sheet date, with an explicit `basis=ttm` dimension and provenance to all component periods. Whether the current period model is sufficient for all TTM calculations must be confirmed before implementation.

### 3.3 Origin, signs and calculation policy

The normalized revision's existing `valueOrigin` should remain authoritative for whether an output is reported or derived. A reported value must never be replaced in raw storage by a derived value. If both exist, retain both revisions and apply the approved selection policy; expose the selected origin.

Recommended sign semantics for derived formulas are listed below, but direct source signs must not be silently flipped. Every provider mapping requiring a sign transformation needs an explicit, reviewed mapping rule and must preserve the untouched source observation. The current defaults all preserve the reported sign, so expense/outflow sign normalization is an approval item.

## 4. Proposed canonical statement metric catalog

Coverage codes are defined in section 7. A code describes expected SEC Company Facts suitability, not guaranteed issuer availability. `R` means reported, `D` means derived, and `R/D` means either origin is allowed only under the stated definition and must remain distinguishable.

| Stable key | Display name and definition | Value kind / semantic unit | Period; applicable dimensions | Origin; annual / quarterly history; priority | SEC expectation |
|---|---|---|---|---|---|
| `revenue` | Revenue recognized from ordinary activities; distinguish consolidated totals from segments and avoid mixing gross/net presentation. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R; yes / yes; Essential | G |
| `costOfRevenue` | Direct costs associated with revenue; company presentation can say cost of sales/services and may classify costs by nature or function. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment`, `classification` | R; yes / yes; Recommended | S |
| `grossProfit` | Revenue less cost of revenue only when that subtotal is reported or components have compatible scope and accounting basis. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R/D; yes / yes; Recommended | S |
| `sellingGeneralAdministrative` | Selling, general and administrative expense; exclude other operating expenses unless source definition explicitly includes them. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R; yes / yes; Optional | S |
| `researchAndDevelopment` | Research and development expense, not capitalized development assets. Retain the source's expense-versus-capitalized distinction. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R; yes / yes; Recommended | S |
| `operatingExpenses` | A reported operating-expense subtotal only. Do not derive by summing a partial list of expense accounts. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, `classification` | R; yes / yes; Recommended | U |
| `operatingIncome` | Reported operating profit/loss. A derived gross-profit-minus-operating-expenses value is permitted only with a complete, compatible expense scope. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R/D; yes / yes; Essential | S |
| `depreciationAndAmortization` | Depreciation and amortization expense/add-back for the period. Do not assume cash-flow add-back, income-statement expense and segment disclosures are interchangeable without context. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R; yes / yes; Recommended | S |
| `ebitda` | SPDE-defined EBITDA. Proposed calculation is operating income plus depreciation/amortization; accept a reported EBITDA only after its definition reconciles to this basis. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, segment if compatible | R/D; yes / yes; Recommended | C |
| `adjustedEbitda` | Management-defined adjusted EBITDA with its reconciliation/adjustments retained; not interchangeable with SPDE EBITDA or another issuer's adjusted EBITDA. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, canonical `adjustment_basis` only if definitions can be normalized | R only; yes / yes; Optional | N |
| `interestExpense` | Interest/finance expense recognized during the period; document whether leases and capitalized interest are included. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, `financing_type` if material | R; yes / yes; Recommended | S |
| `pretaxIncome` | Profit/loss before income taxes, with consistent attribution and continuing/discontinued operation scope. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, attribution if available | R; yes / yes; Recommended | S |
| `incomeTaxExpense` | Income-tax expense/benefit for the period; retain negative benefits and avoid deriving an effective rate from incomparable tax bases. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope` | R; yes / yes; Recommended | S |
| `netIncome` | Profit/loss after tax. Add an attribution/scope dimension where facts distinguish total consolidated profit from amount attributable to parent/common owners. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, attribution | R; yes / yes; Essential | G |
| `eps` | Earnings/loss per share with independent basic and diluted facts. Use `basis=basic` or `basis=diluted`; never collapse the two. | CURRENCY_PER_SHARE / currency_per_share | DURATION; `basis`, share class if relevant | R; yes / yes; Essential | S |
| `weightedAverageShares` | Weighted-average share count used for EPS, separated by basic/diluted basis and share class. Do not substitute period-end shares outstanding. | SHARE_COUNT / shares | DURATION; `basis`, share class | R; yes / yes; Recommended | S |
| `operatingCashFlow` | Net cash provided by/used in operating activities for the period; preserve reported sign and cash-flow classification. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope` | R; yes / yes; Essential | G |
| `capitalExpenditure` | Cash paid for property, plant and equipment (or a separately approved capex definition); not all investing cash outflows. Proposed formula inputs use positive spend magnitude only after explicit sign policy. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, asset class if supported | R; yes / yes; Essential | S |
| `investingCashFlow` | Net cash from investing activities; not a proxy for capex because acquisitions, investments and asset disposals may dominate. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope` | R; yes / yes; Optional | G |
| `financingCashFlow` | Net cash from financing activities, distinct from its components such as borrowing, repayment, dividends and repurchases. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope` | R; yes / yes; Optional | G |
| `dividendsPaid` | Cash dividends paid during the period. Use `class=common`/`preferred` when known; do not add overlapping generic and class-specific observations. | CURRENCY_AMOUNT / currency_amount | DURATION; `class`, `scope` | R; yes / yes; Recommended | S |
| `dividendsPerShare` | Cash dividends declared/paid per share for the period, with class and basis explicit. It is not dividend yield. | CURRENCY_PER_SHARE / currency_per_share | DURATION; `class`, basis/frequency if needed | R; yes / yes; Optional | S |
| `shareRepurchases` | Cash spent repurchasing shares during the period; does not by itself establish net share-count reduction. | CURRENCY_AMOUNT / currency_amount | DURATION; share class, `scope` | R; yes / yes; Recommended | S |
| `stockBasedCompensation` | Recognized share-based compensation expense for the period. Do not equate it with every noncash cash-flow adjustment without verifying the source definition. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, award type if available | R; yes / yes; Recommended | U |
| `cashAndEquivalents` | Cash and cash equivalents at a measurement date. Restricted cash must be separate or explicitly dimensioned; do not silently combine it with unrestricted cash. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, restricted status | R; no / no; Essential | G |
| `shortTermInvestments` | Short-term/current investments at a measurement date. Do not automatically treat all investments as cash equivalents for liquidity or net-debt formulas. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, investment type | R; no / no; Recommended | S |
| `accountsReceivable` | Trade/accounts receivable at a measurement date, net/gross basis and current/noncurrent scope identified where available. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, classification | R; no / no; Recommended | S |
| `inventory` | Inventory at a measurement date; retain source measurement basis and industry-specific valuation context. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, inventory class if available | R; no / no; Recommended | S |
| `currentAssets` | Total current assets at a measurement date; do not reconstruct from only the components that happen to be available. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Essential | G |
| `currentLiabilities` | Total current liabilities at a measurement date; retain current maturity classification and scope. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Essential | G |
| `totalAssets` | Total assets at a measurement date. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Recommended | G |
| `totalLiabilities` | Total liabilities at a measurement date; do not treat as debt. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Recommended | G |
| `debt` | Interest-bearing borrowings/obligations at a measurement date, kept as components by maturity and financing type. | CURRENCY_AMOUNT / currency_amount | INSTANT; `maturity`, `financing_type`, `scope` | R; no / no; Essential | S |
| `totalDebt` | Total interest-bearing debt under an approved inclusion policy. Directly reported totals are accepted only if reconciled to that policy; a derived total must use non-overlapping components. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, explicit lease treatment | R/D; no / no; Essential | C |
| `totalEquity` | Equity at a measurement date; distinguish parent-attributable equity from total equity including non-controlling interests. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, attribution | R; no / no; Recommended | G |
| `goodwill` | Goodwill at a measurement date, kept distinct from other intangible assets. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Optional | S |
| `intangibleAssets` | Identifiable intangible assets at a measurement date, separate from goodwill where the source permits. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, identifiable/unidentifiable basis | R; no / no; Optional | S |
| `sharesOutstanding` | Issued/common shares outstanding at a measurement date; retain share class and do not confuse issuer shares with listed instrument/CDR units. | SHARE_COUNT / shares | INSTANT; share class | R; no / no; Essential | S |

`freeCashFlow` is intentionally placed among calculated metrics below rather than treated as a directly reported statement line.

## 5. Derived metrics, formulas and source requirements

All formulas require compatible issuer, currency, dimensions, accounting scope and period alignment. Exact decimal arithmetic is required. A missing operand, zero denominator, incompatible dimension, unsupported sign convention or incomplete period makes the result unavailable with a diagnostic; it must not be filled with zero or a proxy. Every derived revision must link to every operand revision/source observation.

For percentage and ratio outputs, store dimensionless fractions and apply percent formatting only at presentation. Formula outputs remain `valueOrigin=DERIVED`, with a versioned derivation method. If a provider reports the same measure, retain it as `REPORTED` and do not silently substitute one origin for another.

Every row below describes a derived candidate (`D`). `grossProfit`, `operatingIncome`, `ebitda`, `freeCashFlow` and `totalDebt` may also have a reported candidate (`R`) only when it reconciles to the approved definition; the origin remains explicit on each revision.

| Stable key | Display name and definition | Value kind / period / dimensions | Formula and required source metrics | History / priority | SEC availability |
|---|---|---|---|---|---|
| `revenueGrowth` | Revenue growth for a defined comparison basis. | RATIO / DURATION; `comparison=year_over_year` or `quarter_over_quarter`, plus matching scope/segment | `(current revenue / comparable prior revenue) - 1`; requires same metric dimensions and comparable fiscal periods. | Annual and quarterly; Essential | C |
| `netIncomeGrowth` | Growth in comparable profit after tax; negative/zero base needs an explicit interpretation rather than a misleading percentage. | RATIO / DURATION; comparison and attribution dimensions | `(current netIncome / prior comparable netIncome) - 1`; same attribution and discontinued-operation basis. | Annual and quarterly; Recommended | C |
| `dilutedEpsGrowth` | Growth in diluted EPS across comparable periods. | RATIO / DURATION; `basis=diluted`, comparison | `(current diluted EPS / prior comparable diluted EPS) - 1`; do not calculate across zero or sign-changing bases as an ordinary growth rate. | Annual and quarterly; Recommended | C |
| `grossProfit` | Gross profit when no compatible reported subtotal exists and complete components are available. | CURRENCY_AMOUNT / DURATION; scope/segment | `revenue - costOfRevenue`; same period, currency, scope and classification. | Annual and quarterly; Recommended | C |
| `grossMargin` | Gross profit as a proportion of revenue. | RATIO / DURATION; scope/segment must match | `grossProfit / revenue`; requires reported or approved compatible gross profit and nonzero revenue. | Annual and quarterly; Recommended | C |
| `operatingIncome` | Operating income when no compatible reported subtotal exists and complete components are available. | CURRENCY_AMOUNT / DURATION; scope/segment | `grossProfit - operatingExpenses`; only if the expense subtotal is complete and defined on the same basis. | Annual and quarterly; Essential | C |
| `operatingMargin` | Operating income as a proportion of revenue. | RATIO / DURATION; scope/segment must match | `operatingIncome / revenue`; requires matching operating-profit and revenue definitions. | Annual and quarterly; Essential | C |
| `netMargin` | Net income as a proportion of revenue. | RATIO / DURATION; scope/attribution must match | `netIncome / revenue`; parent-attributable net income must not be mixed with a differently scoped revenue without an approved rule. | Annual and quarterly; Recommended | C |
| `ebitda` | SPDE EBITDA when no compatible reported value exists. | CURRENCY_AMOUNT / DURATION; scope/segment | `operatingIncome + depreciationAndAmortization`; only after resolving what D&A and operating income include. | Annual and quarterly; Recommended | C |
| `freeCashFlow` | Cash generated after PP&E capital expenditure under the SPDE definition. | CURRENCY_AMOUNT / DURATION; scope | `operatingCashFlow - capexSpendMagnitude`; requires compatible period/currency and an explicit capex sign convention. A reported company-defined FCF is a separate reported-origin candidate only if its reconciliation matches this definition. | Annual and quarterly; Essential | C |
| `freeCashFlowMargin` | Free cash flow as a proportion of revenue. | RATIO / DURATION; scope must match | `freeCashFlow / revenue`; requires nonzero revenue and compatible period/scope. | Annual and quarterly; Recommended | C |
| `workingCapital` | Current operating liquidity measure; default proposal is total current assets less total current liabilities (not a cash-only measure). | CURRENCY_AMOUNT / INSTANT; scope | `currentAssets - currentLiabilities`; same date/currency/scope. | At annual and quarterly balance dates; Recommended | C |
| `currentRatio` | Current assets relative to current liabilities. | RATIO / INSTANT; scope | `currentAssets / currentLiabilities`; same measurement date, nonzero liabilities. | At annual and quarterly balance dates; Essential | C |
| `quickRatio` | Liquid current assets relative to current liabilities. | RATIO / INSTANT; scope | Proposed strict formula: `(cashAndEquivalents + shortTermInvestments + accountsReceivable) / currentLiabilities`; only when all components are compatible and non-overlapping. Do not use current assets minus inventory unless prepaid/other excluded items are handled consistently. | At annual and quarterly balance dates; Recommended | C |
| `netDebt` | Interest-bearing debt less unrestricted cash equivalents under an approved debt/cash scope. | CURRENCY_AMOUNT / INSTANT; scope and lease treatment | `totalDebt - unrestricted cashAndEquivalents`; short-term investments are excluded unless separately approved. | At annual and quarterly balance dates; Essential | C |
| `debtToEquity` | Total debt relative to equity. | RATIO / INSTANT; scope, attribution and lease treatment | `totalDebt / totalEquity`; same date and compatible equity/debt scope; unavailable for zero equity. | At annual and quarterly balance dates; Recommended | C |
| `netDebtToEbitda` | Net debt relative to trailing-twelve-month EBITDA at the balance-sheet date. | RATIO / INSTANT; `basis=ttm`, scope/lease policy | `netDebt at date / EBITDA for trailing 12 months`; requires four comparable quarters or an equivalent complete annual/quarterly window. | At annual and quarterly balance dates; Essential | C |
| `totalDebt` | Total debt when no compatible directly reported total exists. | CURRENCY_AMOUNT / INSTANT; scope and lease treatment | Sum non-overlapping `debt` components for the approved financing types and maturity buckets. Do not add a current total that already includes current maturities to long-term debt again. | At annual and quarterly balance dates; Essential | C |
| `returnOnEquity` | Profit attributable to the relevant owners relative to average matching equity. | RATIO / DURATION; scope/attribution | `period net income attributable to owners / average(start,end) equity attributable to those owners`; requires opening and closing equity and matching attribution. | Annual and quarterly; Recommended | C |
| `returnOnAssets` | Profit from the period relative to average assets. | RATIO / DURATION; consolidated scope | `consolidated period net income / average(start,end) total assets`; require same consolidated scope and opening/closing balances. | Annual and quarterly; Optional | C |
| `returnOnInvestedCapital` | NOPAT relative to average invested capital under a defined policy. | RATIO / DURATION; scope, tax and lease policy | Proposed `NOPAT / average investedCapital`; `NOPAT = operatingIncome * (1 - effective tax rate)`; `investedCapital = equity + interest-bearing debt - cash` pending lease, cash and tax policy. | Annual and quarterly; Recommended | C |
| `cashConversion` | Operating cash flow converted from accounting earnings. The proposed definition is OCF divided by net income; the name must not hide this definition. | RATIO / DURATION; matching scope/attribution | `operatingCashFlow / netIncome`; unavailable for zero denominator; flag negative/near-zero earnings because the ratio can be misleading. | Annual and quarterly; Recommended | C |
| `interestCoverage` | Operating profit available to cover interest/finance expense. | RATIO / DURATION; scope, financing/lease treatment | `operatingIncome / interestExpenseMagnitude`; only after expense sign and finance-cost scope are normalized consistently. | Annual and quarterly; Recommended | C |
| `dilutedSharePremium` | Incremental diluted weighted-average shares relative to basic weighted-average shares. | RATIO / DURATION; share class | `(weightedAverageShares[basis=diluted] / weightedAverageShares[basis=basic]) - 1`; requires same period/class and nonzero basic shares. This is a potential dilution measure, not realized issuance. | Annual and quarterly; Optional | C |
| `dilutedShareCountGrowth` | Year-over-year change in diluted weighted-average shares, a proxy for per-share dilution trend. | RATIO / DURATION; `basis=diluted`, comparison, share class | `(current diluted weighted-average shares / prior-year comparable diluted weighted-average shares) - 1`; adjust for splits/reorganizations or mark incomparable. | Annual and quarterly; Recommended | C |
| `dividendPayoutRatio` | Common cash distributions relative to comparable earnings attributable to common owners. | RATIO / DURATION; `class=common`, attribution | `common dividends paid / net income attributable to common owners`; negative/zero earnings require explicit diagnostic, not an ordinary payout interpretation. | Annual and quarterly; Recommended | C |
| `capitalExpenditureToRevenue` | Capital expenditure intensity relative to revenue. | RATIO / DURATION; scope/segment | `capexSpendMagnitude / revenue`; requires compatible scope, period, currency and sign policy. | Annual and quarterly; Optional | C |
| `stockBasedCompensationToRevenue` | Recognized share-based compensation relative to revenue. | RATIO / DURATION; scope/segment | `stockBasedCompensation / revenue`; only when the SBC definition and revenue scope match. | Annual and quarterly; Optional | C |
| `investedCapital` | Optional supporting balance measure for ROIC, not a standalone score. | CURRENCY_AMOUNT / INSTANT; scope/lease policy | Proposed `totalEquity + totalDebt - cashAndEquivalents`; definition of leases, restricted cash, excess cash and noncontrolling interests must be approved. | At annual and quarterly balance dates; Optional | C |

### 5.1 Directly reported versus derived preference

The proposed values should follow these rules:

- Facts such as revenue, cash, total assets, EPS and cash-flow statement lines are reported observations if actually present in source data.
- Derived ratios and growth values are separate metric definitions with explicit periods/dimensions and complete source links.
- `grossProfit`, `operatingIncome`, `totalDebt`, `ebitda`, and `freeCashFlow` may have both a reported candidate and an SPDE-derived candidate only when the reported definition can be reconciled to the canonical definition. They remain distinct revisions with distinct `valueOrigin`.
- Company-defined adjusted EBITDA is not an alias for SPDE EBITDA. Keep `adjustedEbitda` as a separate optional key and retain management's reconciliation/definition as evidence; do not aggregate it with standard EBITDA.
- SEC facts already mapped to a canonical key do not automatically prove a compatible definition. Source tags, dimensions, currency, units, filing form, attribution and period must pass mapping validation first.

## 6. US GAAP and IFRS considerations

The current implementation proves only the tags explicitly listed in section 2.3. The following are mapping-review concerns, not proposed new SEC concept mappings:

1. **Revenue and gross profit:** Revenue may be presented gross or net, with industry-specific recognition. Gross profit may not be a face-statement subtotal, particularly where expenses are classified by nature. Segment revenue is not additive to consolidated revenue if eliminations or intersegment sales exist.
2. **Operating profit:** US-GAAP operating income and IFRS operating profit labels can differ in included items and presentation. Do not map by label alone; verify definition, scope and issuer filing context.
3. **Net income attribution:** Consolidated profit/loss and amounts attributable to parent owners/non-controlling interests are not equivalent. The existing mapping combines concepts with different possible attribution; this deserves review before downstream ROE, EPS or margin use.
4. **Equity attribution:** Total equity including NCI is not interchangeable with parent-attributable equity. Numerator/denominator attribution must align for return ratios.
5. **Cash and restricted cash:** Cash-flow statements may reconcile cash, cash equivalents and restricted cash differently. Keep restricted status distinct if source facts permit; do not use restricted cash in net debt or quick ratio by default.
6. **Debt and leases:** Balance-sheet maturity may combine borrowings and lease liabilities. Current mappings include lease-obligation concepts under `debt` without a financing-type dimension. A reviewed policy must decide whether leases are included in total debt/leverage ratios and preserve separate components.
7. **Cash-flow classification:** IFRS choices can differ from US-GAAP classification for interest/dividends, and issuers may present totals/components differently. Match actual reported statement classification; do not infer operating cash flow or capex from labels alone.
8. **Expenses and signs:** Taxonomy facts may represent income, expense, or cash outflow with different signs. A mapping-specific sign convention is necessary before deriving margins, EBITDA, FCF or coverage ratios. Raw source values remain untouched.
9. **EPS and shares:** Basic/diluted EPS and weighted-average shares are period measures and can be affected by split restatements, continuing operations and attribution. They are not interchangeable with instant shares outstanding.
10. **Non-GAAP disclosures:** EBITDA and adjusted EBITDA often use issuer-specific definitions, reconciliations, exclusions and add-backs. Company Facts does not guarantee a standardized fact for these measures. Filing/earnings-release extraction may be necessary, and reported adjustments must remain auditable.
11. **SEC scope:** Company Facts supplies standardized facts for a subset of standard taxonomies and does not expose every filing context, custom extension, dimensional fact or reconciliation. A valid Company Facts payload is not proof that every metric or period is covered.

For Canadian SEDAR+ issuers, the same SPDE keys can generally represent economically equivalent measures, but mapping must be based on the issuer's actual accounting standard, filing language, currency, reporting periods, dimensions and definitions. The project status says no SEDAR+ adapter or verified public bulk API is established. A Canadian filing path may need document extraction rather than Company-Facts-style structured facts. No SEC coverage assumption should be applied to Canadian-only issuers.

## 7. SEC Company Facts availability matrix

### 7.1 Availability classes

| Code | Classification | Meaning |
|---|---|---|
| G | Generally available | Common standardized statement fact for many reporting issuers; still not guaranteed for every issuer, period or taxonomy. |
| S | Some issuers | A standard fact may exist, but presentation, taxonomy tag, industry or issuer reporting choices materially affect availability. |
| U | Unreliable/inconsistent | Similar tags can encode different scopes or definitions, or the statement line is not consistently standardized. |
| N | Not reliably available through Company Facts | Usually requires custom concepts, detailed notes, management disclosure or another source. |
| C | Requires calculation or another source | Not a directly comparable Company Facts fact under the proposed definition; depends on compatible base facts and/or market data. |

These classes describe expected source capability, not measured coverage of SPDE's authorized universe. An implementation phase should measure actual metric-period coverage by issuer and keep unavailable, unsupported, unmapped, invalid and ambiguous observations as separate diagnostic outcomes.

### 7.2 Metric-by-metric expected coverage

| Metric key(s) | Class | Coverage and mapping caution |
|---|---|---|
| `revenue` | G | Current mappings exist for several US-GAAP tags and one IFRS tag; verify gross/net, scope and period context. |
| `costOfRevenue` | S | Industry terminology and presentation vary; no current mapping. |
| `grossProfit` | S | Current tags exist, but many issuers do not report the subtotal as a standard line. |
| `sellingGeneralAdministrative` | S | May be split, combined or absent; no current mapping. |
| `researchAndDevelopment` | S | One current US-GAAP mapping; capitalized development and issuer-specific presentation limit comparability. |
| `operatingExpenses` | U | Definitions vary by presentation and included components; no safe subtotal should be inferred from partial expense tags. |
| `operatingIncome` | S | Current US-GAAP/IFRS mappings exist; validate operating-profit scope and unusual items. |
| `depreciationAndAmortization` | S | May be a cash-flow add-back, note disclosure, combined total or custom fact; no current mapping. |
| `interestExpense` | S | Current US-GAAP mappings exist; finance cost, lease interest and capitalized interest scope can vary. |
| `pretaxIncome` | S | Common statement concept but not currently extracted/mapped; attribution/continuing-operation context matters. |
| `incomeTaxExpense` | S | Common fact, but tax expense/benefit signs and discrete tax items need care; no current mapping. |
| `netIncome` | G | Current mappings exist, but parent-attributable and total consolidated profit must be dimensioned/reconciled. |
| `eps` | S | Basic/diluted tags exist in current US-GAAP/IFRS mappings; may be restated for splits and differ by attribution basis. |
| `weightedAverageShares` | S | Often present in EPS disclosures but no current extraction; basic/diluted and split-adjusted context required. |
| `operatingCashFlow` | G | Current US-GAAP/IFRS mappings exist; classification and sign must follow the actual cash-flow statement. |
| `capitalExpenditure` | S | One US-GAAP PP&E-payment mapping exists; no current IFRS mapping; broader capex may not be represented by one fact. |
| `investingCashFlow` | G | A standardized subtotal is common, but acquisitions/investments make it unsuitable as a capex proxy. |
| `financingCashFlow` | G | A standardized subtotal is common; classification of components may differ. |
| `dividendsPaid` | S | US-GAAP mappings exist; generic/class-specific concepts can overlap and IFRS classification varies. |
| `dividendsPerShare` | S | Company Facts may include per-share disclosures, but payment frequency, class and declared/paid basis vary; no current mapping. |
| `shareRepurchases` | S | Current US-GAAP mappings exist; gross spend does not equal net share reduction. |
| `stockBasedCompensation` | U | Current US-GAAP mappings exist, but recognized expense and cash-flow adjustment may not be semantically identical. |
| `cashAndEquivalents` | G | Current US-GAAP mappings exist; restricted-cash inclusion needs separate treatment. |
| `shortTermInvestments` | S | Varies by issuer and instrument classification; not all marketable securities are cash equivalents. |
| `accountsReceivable` | S | Often disclosed but current/noncurrent, trade/other and net/gross distinctions matter. |
| `inventory` | S | Common for manufacturers/retailers; naturally absent or immaterial for many issuers. |
| `currentAssets`, `currentLiabilities` | G | Common statement totals; no current IFRS mapping. |
| `totalAssets`, `totalLiabilities`, `totalEquity` | G | Common totals; current implementation maps US-GAAP only, and equity attribution differs. |
| `debt` | S | Components may be disclosed in multiple tags/notes; current mappings cover US-GAAP only and mix lease/borrowing concepts. |
| `totalDebt` | N | No current tag mapping; no directly reported total is guaranteed to follow one SPDE definition. |
| `goodwill`, `intangibleAssets` | S | Standard facts may be available but separate identifiable intangibles and goodwill vary by issuer and filing detail. |
| `sharesOutstanding` | S | Current US-GAAP DEI mapping exists; measurement date, share class and later events matter. |
| `revenueGrowth`, `netIncomeGrowth`, `dilutedEpsGrowth` | C | Derived from comparable periods; Company Facts may contain issuer-calculated growth but that should not be substituted without definition matching. |
| `grossMargin`, `operatingMargin`, `netMargin`, `freeCashFlowMargin` | C | Derived ratios; numerator/denominator scope and sign must match. |
| `freeCashFlow` | C | Requires a specified FCF formula and reliable capex/OCF; issuer-reported FCF is often non-GAAP and inconsistent. No current calculation is implemented. |
| `workingCapital`, `currentRatio`, `quickRatio` | C | Derived from balance-sheet facts at the same measurement date; quick-ratio components may be unavailable or overlap. |
| `netDebt`, `debtToEquity`, `netDebtToEbitda`, `investedCapital` | C | Require explicit debt/lease/cash definitions; leverage ratio also needs a comparable TTM EBITDA series. |
| `returnOnEquity`, `returnOnAssets`, `returnOnInvestedCapital` | C | Require aligned period income and average opening/closing balances; ROIC additionally requires approved tax/invested-capital policy. |
| `cashConversion`, `interestCoverage` | C | Require compatible flow facts and denominator/sign rules; negative/zero denominators can make interpretation invalid. |
| `dilutedSharePremium`, `dilutedShareCountGrowth` | C | Require basic/diluted weighted-average shares, comparable periods and split/reorganization handling. |
| `dividendPayoutRatio` | C | Requires common dividends and matching common-attributable earnings; negative earnings need a diagnostic. |
| `capitalExpenditureToRevenue`, `stockBasedCompensationToRevenue` | C | Derived ratios; coverage limited by capex/SBC definitions and matching scope. |
| `ebitda` | C | No current tag mapping or calculation exists. Derivation depends on approved operating-income and D&A definitions; any reported candidate must reconcile to that basis. |
| `adjustedEbitda` | N | Requires issuer-specific non-GAAP disclosure and reconciliation; Company Facts is not a reliable standardized source. |

### 7.3 Canadian-source outlook

The same canonical keys should be reusable for SEDAR+ and future providers when the underlying economic definition matches. Provider mapping must retain provider namespace, source tag/document location, source unit/currency, filing date/accession or document identifier, raw dimensions and transformation provenance.

Likely SEDAR+ document extraction needs include cost of sales, detailed expenses, D&A, debt maturity/lease breakdown, working-capital components, capex, segment facts, SBC, dividends and any non-GAAP EBITDA reconciliation. Do not classify these as reliably available from SEDAR+ until retrieval method, permitted use, source structure and actual issuer coverage are verified.

Canadian statements may report in CAD or another functional/presentation currency and may use IFRS or another permitted accounting basis. Preserve the reported currency and standard; do not convert currencies or translate tags solely from similar labels. Currency conversion for valuation must be a separate explicit calculation with dated FX provenance.

## 8. Annual and quarterly history requirements

The project target remains five complete fiscal years and up to 20 quarters, with an approved minimum of three years (four also acceptable). Missing or unreliable history remains missing and lowers coverage/confidence under the existing policy; it is never a zero value or a reason to fabricate a period.

| Metric family | Annual history | Quarterly history | Period kind |
|---|---|---|---|
| Income statement and cash-flow statement facts | Essential for long-term trends | Essential for recent momentum and changes | DURATION |
| EPS and weighted-average shares | Meaningful | Meaningful; split restatements and period basis must match | DURATION |
| Balance-sheet facts | Meaningful at fiscal year-end | Meaningful at each quarter-end | INSTANT |
| Margins, growth and cash-flow ratios | Annual comparisons are meaningful | Standalone-quarter comparisons are meaningful; YoY is preferred for seasonality, QoQ is a separate comparison dimension | DURATION |
| Current ratio, quick ratio, working capital, debt/equity, net debt | Measure at each reporting date | Measure at each reporting date | INSTANT |
| ROE, ROA, ROIC | Annual period income divided by aligned average balances | Quarterly-period income divided by aligned average balances; may require annualization for display only | DURATION |
| Net debt / EBITDA | Measure at reporting date using a defined trailing-12-month EBITDA window | Measure at each quarter-end using comparable TTM EBITDA | INSTANT with `basis=ttm` |
| Share dilution trend | Annual comparable weighted-average shares | Quarterly same-quarter-prior-year comparisons; sequential comparison is distinct | DURATION |

SEC filings can report YTD durations rather than discrete quarters. The active normalizer can derive supported additive currency-amount flows by subtracting compatible cumulative values and preserves source links; it does not derive EPS or balance-sheet values by subtraction. Missing cumulative periods remain unavailable. For annual history, keep the reported fiscal-year period even when the annual observation is also used with a nine-month fact to derive Q4.

Five years of import range does not by itself prove five complete fiscal years are present. Coverage reporting should count complete, comparable issuer fiscal periods for each metric/dimension and distinguish fiscal-year lengths, stub periods, restatements and missing quarters.

## 9. Missing-data and coverage diagnostic recommendations

Every issuer/period/metric/dimension should resolve to one of explicit states, with source facts and prior revisions retained:

- `AVAILABLE_REPORTED`
- `AVAILABLE_DERIVED`
- `NOT_REPORTED` (complete authoritative snapshot has no compatible fact)
- `NOT_COLLECTED` (adapter currently does not request/extract the measure)
- `UNMAPPED_SOURCE_CONCEPT`
- `UNSUPPORTED_TAXONOMY_OR_CUSTOM_CONCEPT`
- `INCOMPATIBLE_PERIOD_KIND`
- `INCOMPATIBLE_UNIT_OR_CURRENCY`
- `INCOMPATIBLE_DIMENSIONS_OR_SCOPE`
- `INVALID_SOURCE_FACT`
- `INCOMPLETE_SOURCE_SNAPSHOT` (do not withdraw an earlier selection)
- `AMBIGUOUS_OR_CONFLICTING`
- `DERIVATION_INPUT_MISSING`
- `DERIVATION_NOT_APPROVED`
- `OUTSIDE_HISTORY_WINDOW`

Recommended coverage reports should include:

1. Metric key, display definition, dimensions and period kind.
2. Expected versus observed annual/quarterly periods and the dates/fiscal labels actually present.
3. Reported/derived origin, currency/unit, source provider, filing date/accession and revision selected.
4. Missing-period count and explicit diagnostic code/reason.
5. Source completeness/authority state. An incomplete Company Facts response must not be reported as proof a metric disappeared.
6. Separate coverage for standard SEC concepts and custom/unmapped concepts; no inference that absence means zero.
7. Aggregated coverage by Fundamental & Quantitative criterion only after an approved criterion-to-metric evidence design. Do not change criterion weights or score rules in this catalog milestone.

The existing normalization issue mechanism can represent many of these outcomes, but the complete user-facing coverage model and its criterion aggregation are not implemented. Coverage percentages should use an explicitly approved denominator and period window; they should not obscure whether a missing value is unsupported, not collected, incomplete or invalid.

## 10. Recommended implementation phases

1. **Approve definitions and policies.** Resolve the questions in section 11, including dimensions, attribution scope, signs, debt/lease policy, EBITDA/FCF/ROIC formulas and whether market/forecast values belong in this catalog.
2. **Publish a version-controlled canonical catalog specification.** Define keys, display/definition text, value kind, canonical unit, expected period kind, allowed dimensions, sign convention, source operands, formula/version, annual/quarterly applicability, priority and retirement policy. Keep it provider-independent.
3. **Reconcile current catalog and adapter inventory.** Compare definitions, extraction candidates and provider mappings; retain configured customizations and disabled mappings. Add no mapping solely from a matching label. Resolve the identified net-income, equity, cash, debt/lease, dividends and SBC scope collisions before using them in assessment calculations.
4. **Approve SEC mappings metric by metric.** Verify taxonomy release, concept definition, unit, sign, duration/instant semantics, dimensions and issuer sample coverage. Add provenance and regression cases per mapping; keep unapproved concepts unmapped with diagnostics.
5. **Implement only approved derivations.** Use exact decimal arithmetic, explicit algorithm versions, complete operand links and compatibility guards. Preserve both reported and derived revisions and explicit current-selection reasons.
6. **Build coverage diagnostics and isolated tests.** Cover unavailable/invalid/incomplete facts, fiscal calendars, restatements, dimensions, currency, sign and five-year/20-quarter adequacy. Use the existing isolated API test-database runner only; do not use `dev.db` or the existing `test.db`.
7. **Measure issuer-level coverage before assessment integration.** Report the percentage and quality of usable metric-periods by issuer and dimensions. Review the authorized universe and Canadian issuer representation; do not treat catalog existence as coverage.
8. **Design the Canadian source path.** Verify SEDAR+ access/terms, issuer identity, accounting standard, document structure and achievable historical coverage before implementation.
9. **Separately approve assessment evidence integration.** Map financial measures to the existing criteria and apply the established missing-data/confidence policy without changing weights or category methodology.

## 11. Open questions requiring architectural decisions

1. **Catalog metadata location:** Should full definitions/formulas/dimensions/source requirements be version-controlled application data, expanded schema fields, or both? How will definition versions be retained when an approved formula changes?
2. **Canonical scope defaults:** Does `{}` mean "entity-wide as reported" or "consolidated"? Should every mapped consolidated fact carry `scope=consolidated`, and how will sources without explicit context be represented?
3. **Attribution:** Should `netIncome`/`totalEquity` use separate canonical keys or `attribution` dimensions for parent, NCI and total consolidated values? How should EPS-linked earnings choose the matching basis?
4. **Sign policy:** Should costs and cash outflows be canonical positive magnitudes while income/cash-flow totals retain economic sign? Which source tags require sign transforms, and how should source-context signs be audited?
5. **Debt definition:** Does total debt include lease liabilities, current portions, supplier finance and other financing obligations? Which components are additive/non-overlapping? Should total debt accept a reported total only after reconciliation?
6. **Cash/net debt:** Are restricted cash and short-term investments excluded from net debt? What definition of cash is acceptable for quick ratio and invested capital?
7. **EBITDA:** Is canonical EBITDA strictly `operatingIncome + depreciationAndAmortization`, or should it use another EBIT basis? When can reported issuer EBITDA be considered equivalent? Should adjusted EBITDA be an optional separate definition with issuer-specific dimensions/evidence?
8. **Return metrics:** Which numerator and denominator scope is canonical for ROE/ROA? What tax-rate and lease treatment should ROIC use? What should happen with negative/zero equity, tax benefits or discontinued operations?
9. **Growth metrics:** Which comparison bases are supported (YoY, QoQ, annualized)? How are zero/negative bases, stub periods, 52/53-week calendars, splits and restatements handled?
10. **Period model:** Is storing a TTM-derived leverage denominator as an `INSTANT` ratio with `basis=ttm` sufficient, or is an explicitly represented trailing duration required? How should non-calendar fiscal quarters and 52/53-week fiscal years be keyed?
11. **Segment dimensions:** Which segment facts are in scope, how are segment identifiers made stable across filings, and can segment totals be reconciled without double-counting eliminations?
12. **Forecast and valuation inputs:** Should analyst estimates, management guidance, share price, market capitalization, enterprise value, P/E, FCF yield and PEG be definitions in this same issuer financial catalog, or should their distinct market/forecast time bases be addressed by the corresponding existing domain models while reusing financial base metrics? No new model is proposed here.
13. **Priority and coverage thresholds:** Which metrics are essential versus recommended/optional for each criterion, and what issuer-level coverage evidence is required before assessment integration? This decision must not alter existing category weights or missing-data rules.
14. **Canadian source requirements:** Which SEDAR+ retrieval methods and uses are permitted, what languages/documents must be supported, and what level of structured extraction/provenance is feasible?

## 12. Files inspected

- [AGENTS.md](../AGENTS.md)
- [SPDE-PROJECT-STATUS.md](./SPDE-PROJECT-STATUS.md)
- [schema.prisma](../apps/api/prisma/schema.prisma)
- [financial-catalog.ts](../apps/api/src/providers/financial/financial-catalog.ts)
- [financial-catalog.test.ts](../apps/api/src/providers/financial/financial-catalog.test.ts)
- [financial-dimensions.ts](../apps/api/src/providers/financial/financial-dimensions.ts)
- [financial-normalizer.ts](../apps/api/src/providers/financial/financial-normalizer.ts)
- [financial-normalization-service.ts](../apps/api/src/providers/financial/financial-normalization-service.ts)
- [sec-facts-service.ts](../apps/api/src/providers/sec/sec-facts-service.ts)
- [sec-quarter-normalizer.ts](../apps/api/src/providers/sec/sec-quarter-normalizer.ts)
- [sec-import-routes.ts](../apps/api/src/routes/sec-import-routes.ts)
- [seed.ts](../apps/api/src/seed.ts)

