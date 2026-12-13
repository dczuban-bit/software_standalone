# SPDE Financial Metric Catalog and Data Coverage Proposal

**Status:** Documentation of the financial metric catalog and data coverage. Definitions explicitly marked approved record semantic approval. Documentation completion requires separately authorized changes to be committed and verified; implementation requires its own explicit authorization.

**Audit basis:** Catalog-wide methodology closure and dependency audit reconciled against the governing documents on December 11, 2026. The five-batch inventory and dependencies were independently reviewed against `main`.

## 1. Executive summary

SPDE already has the right architectural foundation for provider-independent financial data: issuer-level `FinancialPeriod`, a canonical metric definition, provider mappings, dimension-aware normalized metric identities, immutable revisions, and source links. Keep that architecture. The approved direction is for version-controlled application configuration to be authoritative for metric definitions, formulas and provider mappings, with database persistence of the deployed definitions and mappings.

The current catalog is not yet a complete definition of SPDE's financial needs. The runtime defaults define 23 keys, but they mostly identify a display name, period kind, value kind, and a sign-preservation rule. Every default has a null canonical unit. Several keys have no SEC concept mapping, and the SEC extraction list is maintained separately from the mapping seed. The current definitions do not specify metric semantics, canonical dimensions, formulas, required operands, coverage expectations, or history requirements.

The proposed catalog separates:

1. **Reported statement facts** from **derived measures**.
2. **Metric identity** from provider-specific concepts and source dimensions.
3. **Currency denomination** from physical unit (for example, USD amounts versus shares).
4. **Similar-looking but non-equivalent accounting concepts**, such as parent-attributable versus consolidated earnings, restricted versus unrestricted cash, and borrowings versus lease liabilities.

The catalog below is intentionally broader than SEC Company Facts. Its availability classifications are planning estimates, not issuer-level coverage guarantees or approval to add mappings. SEC EDGAR is the first implementation target for US financial statements. Canadian source coverage is a later investigation. FMP Basic and Yahoo Finance are not production dependencies. No new SEC concept mapping is proposed as an implementation change.

The approved direction also fixes the `operatingCashFlowToNetIncome` and `dilutedShareCountPremium` keys, the separate `dilutedShareCountGrowth` proxy, working-capital and FCF formulas, borrowing-only debt, net-debt cash treatment, scope vocabulary, sign/provenance rules, standard versus adjusted EBITDA, and the separation of market/valuation/forecast data. Remaining decisions and implementation research are classified in [financial-metric-catalog-decisions.md](./financial-metric-catalog-decisions.md); no SEC mapping is approved merely by its appearance in this proposal.

### 1.1 Approved revenue and net-income semantic definitions

The following definitions are approved at the semantic level. They do not approve a source concept mapping or add implementation behavior.

- **`revenue`:** "The issuer's reported consolidated top-line revenue for the reporting period, as defined by its applicable accounting framework and business model, excluding amounts separately presented that are not classified as revenue."
  - Preserve bank and insurer ordinary revenue that is recognized under their applicable reporting models.
  - Preserve distinct reported concepts such as net sales and total revenues instead of treating them as interchangeable.
  - `netSales` remains a candidate metric only. It is not a stable production catalog key and must not be enabled or implemented in this change.
- **`netIncome`:** Consolidated net income/loss including noncontrolling interests.
- **`netIncomeAttributableToParent`:** Net income/loss attributable to the parent.

The taxonomy concepts below remain candidate source concepts, not approved mappings:

| Candidate concept | Potential meaning and required evidence |
|---|---|
| `RevenueFromContractWithCustomerExcludingAssessedTax` | Candidate revenue concept; eligible only after filing presentation establishes the applicable consolidated top-line measure. |
| `Revenues` | Candidate broad revenue concept; eligible only after filing evidence and reconciliation establish the intended measure. |
| `SalesRevenueNet`, `SalesRevenueGoodsNet` | Candidate net-sales or goods-revenue concepts; do not assume equivalence with `Revenues` or with each other. |
| `ifrs-full:Revenue` | Candidate IFRS concept; no IFRS mapping is approved by this document. |
| `NetIncomeLoss` | Candidate parent-attributable or other net-income concept; do not classify it universally from its tag name. |
| `ProfitLoss` | Candidate total or other profit/loss concept; do not classify it universally as consolidated income including NCI from its tag name. |
| `NetIncomeLossAttributableToParent` | Candidate parent-attributable metric; classification still requires taxonomy and filing evidence. |
| `ifrs-full:ProfitLoss` | Candidate IFRS profit/loss concept; no IFRS mapping is approved by this document. |

When taxonomy documentation or filing presentation does not establish the semantic definition and context, preserve the source observation and leave the canonical metric unresolved.

### 1.2 Approved operating-cash-flow semantic definition

The following definition is approved at the semantic level. It does not approve a source concept mapping or any implementation behavior.

- **`operatingCashFlow`:** Net cash provided by or used in operating activities for the reporting period, as reported under the applicable accounting framework and on the issuer's complete consolidated basis.
- Preserve the complete consolidated operating-cash-flow subtotal, including any discontinued-operation amounts if those amounts are included in that reported total.
- A continuing-operation-only or discontinued-operation-only fact is not interchangeable with the complete consolidated OCF total. Preserve it as a separate candidate or reject it for canonical OCF.
- Require a duration period and verified consolidated statement-of-cash-flows context. Do not infer consolidated scope from ticker, exchange or Company Facts entity-wide applicability.
- Preserve the reported source sign. Positive values are net operating-cash inflows and negative values are net operating-cash outflows. OCF is not sign-transformed by SPDE.

#### Candidate source concepts

| Candidate concept | Framework and mapping state |
|---|---|
| `us-gaap:NetCashProvidedByUsedInOperatingActivities` | Retained as a candidate US-GAAP source concept only. No production mapping is approved. |
| `ifrs-full:CashFlowsFromUsedInOperatingActivities` | Retained as a candidate IFRS source concept only. Framework and taxonomy presentation require later validation. No production mapping is approved. |

Eligibility requires the actual taxonomy definition and filing presentation to identify the complete consolidated operating-cash-flow total. Segment, geographic, individual operating-adjustment, working-capital-component, parent-only and continuing/discontinued-operation-only facts are not substitutes for that total.

#### Currency, unit and scaling

- Require a verified monetary XBRL unit and currency.
- Establish the issuer's reporting currency from filing evidence, not ticker, exchange or assumption.
- Interpret and preserve source scaling and decimals exactly.
- Require consistent currency and compatible units for period derivation.
- Do not perform implicit FX conversion.
- Do not subtract observations with different currencies or incompatible units.

#### Cumulative and standalone periods

OCF is a duration metric. Filing dates determine actual period boundaries; `fy`, `fp` and `frame` labels do not override those boundaries.

Stand-alone-quarter derivation is permitted only when all of the following are true:

- The issuer is the same.
- Scope is compatible consolidated scope.
- The metric definition and source concept are the same or semantic equivalence has been reviewed.
- Currency and units are the same and compatible.
- Fiscal-year start is matching and period boundaries are compatible.
- The accounting framework and dimensions are compatible.
- Exact decimal arithmetic is used.

For example, `Q2 = YTD(6M) - YTD(3M)` is compatible only under those conditions. A reported standalone-quarter observation remains preferable to a derived standalone quarter for the same metric, period and dimensions.

Where only cumulative YTD reporting is available, preserve the cumulative fact and use `OCF_CUMULATIVE_ONLY` to indicate that a standalone-quarter value is unavailable. This diagnostic does not make the cumulative YTD observation invalid.

### 1.3 Approved capital-expenditure semantic definition

The following definition is approved at the semantic level. It does not approve a source concept mapping or any implementation behavior.

- **`capitalExpenditure`:** Gross consolidated cash expenditure for property, plant and equipment during the reporting period.
- The metric is limited to PP&E cash purchases or expenditures.
- It is not net investment, total capital investment, total investing cash flow, the change in PP&E on the balance sheet or business-combination consideration.
- It includes an identifiable PP&E cash purchase when the filing explicitly identifies it as PP&E expenditure.
- It excludes a bundled asset acquisition unless filing evidence reliably establishes the PP&E portion.
- It excludes business combinations regardless of whether PP&E is acquired.
- It excludes intangibles, goodwill, acquired software and internally developed software.
- It excludes noncash PP&E additions, including noncash lease additions and PP&E received through other noncash transactions.
- Lease payments are not automatically CapEx.
- PP&E disposal proceeds are not deducted from gross CapEx.

#### Candidate source concepts

| Candidate concept | Framework and mapping state |
|---|---|
| `us-gaap:PaymentsToAcquirePropertyPlantAndEquipment` | Retained as the candidate US-GAAP source concept. No production mapping is approved. |
| IFRS PP&E acquisition concepts | Unresolved candidates; no exact IFRS concept or mapping is proposed. |

A candidate remains eligible only if filing evidence establishes consolidated PP&E cash spending, compatible duration boundaries, verified currency/unit and the required scope. Do not infer a PP&E amount from balance-sheet changes, investing cash flow or bundle purchase consideration.

#### Asset-acquisition boundaries

- **Identifiable PP&E cash purchase:** Include the cash amount when the filing explicitly identifies it as PP&E expenditure.
- **Bundled asset acquisition:** Exclude it unless filing evidence reliably identifies the PP&E cash portion.
- **Business combination:** Exclude it because canonical CapEx is not acquisition consideration or goodwill and PP&E acquired through a business combination.
- Do not estimate excluded portions using PP&E balance changes or any other indirect allocation.

#### Reported origin and sign normalization

Preserve the exact raw source observation, including its original sign.

A reviewed sign transformation may normalize an eligible reported source fact to a positive spending magnitude. The normalized result remains `valueOrigin=REPORTED`, not `DERIVED`, because it is sign normalization of the same reported source fact and not a calculation from another metric.

Record:

- The raw observation and original sign.
- The transformation identifier and version.
- The transformation method and parameters.
- The source fingerprint and provenance.
- The source observation links.

Do not use `abs()`, infer sign from parentheses or filing typography, or apply a sign transform without source-concept and filing validation.

#### Period and currency behavior

CapEx is a duration metric. Preserve annual and standalone-quarter facts separately. Cumulative YTD facts indicate unavailable standalone-quarter values unless compatible derivation is separately supported. Derivation requires exact decimal arithmetic and compatibility of issuer, consolidated scope, source concept, currency/unit, fiscal boundaries and dimensions.

Require verified monetary units and reporting currency from filing evidence. No implicit FX conversion or incompatible-unit subtraction is permitted.

Capital expenditure and operating cash flow remain separate metrics. FCF is deferred; no relationship or FCF calculation is approved.

### 1.4 Approved Revenue Growth semantic definition

The following Revenue Growth semantics are approved for documentation purposes. They do not approve source concepts, mappings, ranking, calculation implementation or a schema change.

- **`revenueGrowth`:** A dimensionless derived ratio from two compatible normalized revenue operand revisions:
  `(currentRevenue / priorComparableRevenue) - 1`.
- Growth is not an issuer-reported fact merely because issuer filing information is used. Preserve the SPDE-derived origin and the exact operand revisions.
- **`as-reported-period growth`:** Uses issuer-reported revenue amounts for two reported fiscal periods without silently adjusting period length or revenue.
- **`period-adjusted comparable growth`:** Requires a separately reviewed and approved methodology to establish comparable reporting windows. No extra-week, stub, acquisition/divestiture or organic-growth adjustment is implicit in this approval.

#### Fiscal-period relationships

Actual start and end dates must be preserved for both operands. Compatibility means equivalent fiscal reporting windows, not identical calendar dates.

- **Annual YoY:** Compare compatible annual reporting windows representing equivalent fiscal years.
- **Quarterly YoY:** Compare the same fiscal-quarter position in comparable fiscal years.
- **Quarterly QoQ:** Compare immediately consecutive fiscal quarters. It is supplementary momentum evidence and must not be annualized.

Ordinary stub periods are excluded from the initial comparisons. A 52-week versus 53-week period may produce as-reported-period growth with an explicit period-length limitation. It may produce period-adjusted comparable growth only after a separate adjustment methodology is approved.

YTD observations are cumulative and must not be substituted for standalone-quarter revenue.

#### Denominator and current-value behavior

- Prior revenue greater than zero: calculate growth.
- Prior revenue equal to zero: growth is unavailable.
- Prior revenue below zero: growth is unavailable under the initial definition.
- Negative current revenue: preserve the mathematically valid positive-base result and record `NEGATIVE_CURRENT_REVENUE`. Do not apply absolute-value or sign transformations.
- Missing, unresolved or incompatible revenue: growth is unavailable, never represented by zero.

#### Scope, framework and provenance

- The initial canonical metric is limited to consolidated revenue. Segment, geographic and parent-attributable revenue are excluded.
- Currency, units, issuer, scope, source-concept semantics and accounting-framework compatibility must be verified.
- IFRS/US GAAP framework changes require demonstrable comparability or make growth unavailable.
- FX conversion and organic growth remain deferred or separate future work.
- Restatements and conflicting source observations follow the approved Stage 0 precedence policies.
- Source concepts remain candidates until separately approved through the source-mapping process.

#### Two-period derived identity

Revenue Growth requires an unambiguous derived identity containing:

- Both operand period IDs and actual period keys
- Both operand normalized revision IDs
- Comparison basis
- Growth interpretation
- Formula identifier and version
- Canonical dimensions and issuer context

Annual YoY, quarterly YoY and quarterly QoQ; as-reported-period growth and period-adjusted comparable growth; and different period pairs must remain distinct.

The existing normalized metric identity uses one `financialPeriodId`; the physical representation of this two-period requirement is unresolved. A schema or implementation design is not approved or proposed by this semantic review.

### 1.5 Approved Net Income Growth semantic definition

The following Net Income Growth semantics are approved for documentation purposes. They do not approve source concepts, mappings, ranking, calculation implementation or a schema change.

- **`netIncomeGrowth`:** A dimensionless SPDE-derived ratio from two compatible consolidated net-income operand revisions:
  `(currentNetIncome / priorComparableNetIncome) - 1`.
- Both operands must be consolidated net income/loss including noncontrolling interests. Parent-attributable net income, continuing-operation-only income and discontinued-operation-only income are not substitutes.
- Reuse `as-reported-period growth` and `period-adjusted comparable growth` as distinct interpretations.
- Annual YoY is primary, quarterly YoY is secondary and quarterly QoQ is supplementary. Stub periods are excluded initially.
- Actual period start/end dates must be retained. Compatibility means equivalent fiscal reporting windows, not identical calendar dates.
- YTD net income is not standalone-quarter net income.

#### Transition and denominator rules

| Prior net income | Current net income | Growth treatment | Diagnostic |
|---|---|---|---|
| Greater than zero | Greater than zero | Calculate normally | None |
| Greater than zero | Equal to zero | Calculate exactly `-100%` | `ZERO_CURRENT_NET_INCOME` |
| Greater than zero | Less than zero | Calculate the mathematical result | `PROFIT_TO_LOSS_TRANSITION` |
| Equal to zero | Any value | Unavailable | `ZERO_PRIOR_NET_INCOME` |
| Less than zero | Greater than zero | Unavailable | `LOSS_TO_PROFIT_TRANSITION` |
| Less than zero | Less than zero | Unavailable | `CONTINUING_NET_LOSS` |
| Less than zero | Equal to zero | Unavailable | `LOSS_TO_ZERO_TRANSITION` |

A positive prior base with negative current net income can produce a mathematical value below `-100%`; preserve it and record `PROFIT_TO_LOSS_TRANSITION`. Do not apply absolute values or sign transformations.

Negative prior bases do not provide a meaningful ordinary percentage denominator. Preserve the operand values and periods but leave growth unavailable.

#### Consolidated scope and discontinued operations

- Both operands must include noncontrolling interests as complete consolidated net income.
- Continuing-operation-only and discontinued-operation-only observations are not substitutes.
- A discontinued-operation presentation change does not automatically invalidate growth when both operands remain demonstrably complete, comparable consolidated net income.
- If complete consolidated scope or presentation comparability cannot be established, growth is unavailable under `NET_INCOME_OPERATION_SCOPE_CONFLICT`.

#### Framework, currency and provenance

- Accounting-framework changes require demonstrable comparability or make growth unavailable.
- Currency, units, issuer, scope, source-concept semantics and attribution must be compatible.
- FX conversion remains deferred.
- Restatements and source conflicts follow the approved Stage 0 precedence policies.
- Source concepts remain candidates until separately approved through the source-mapping process.

#### Diagnostics and deferred metric

The following diagnostic conditions are semantically approved:

- `ZERO_CURRENT_NET_INCOME`
- `ZERO_PRIOR_NET_INCOME`
- `PROFIT_TO_LOSS_TRANSITION`
- `LOSS_TO_PROFIT_TRANSITION`
- `CONTINUING_NET_LOSS`
- `LOSS_TO_ZERO_TRANSITION`
- `NET_INCOME_SCOPE_CONFLICT`
- `NET_INCOME_ATTRIBUTION_CONFLICT`
- `NET_INCOME_OPERATION_SCOPE_CONFLICT`
- `NET_INCOME_FRAMEWORK_INCOMPARABLE`
- `NET_INCOME_RESTATEMENT_UNRESOLVED`
- `NET_INCOME_FISCAL_PERIOD_INCOMPATIBLE`

Canonical diagnostic identifiers and storage representation remain unresolved.

Absolute net-income change is a separate deferred metric and is not part of `netIncomeGrowth`.

#### Two-period derived identity

Net Income Growth requires the same unambiguous two-period derived identity requirement as Revenue Growth:

- Both operand period IDs and actual period keys
- Both operand normalized revision IDs
- Comparison basis
- Growth interpretation
- Formula identifier and version
- Canonical dimensions and issuer context

The existing normalized identity uses one `financialPeriodId`. The physical representation is unresolved and no schema or implementation design is approved.

### 1.6 Approved Gross Profit semantic definition

The following Gross Profit semantics are approved for documentation purposes. They do not approve source concepts, mappings, ranking, calculation implementation or a schema change.

- **`grossProfit`:** The consolidated gross-profit amount for a reporting period, representing revenue less the direct costs of revenue included in the issuer's applicable accounting presentation, before broader operating expenses.
- It may be sourced from an eligible reported gross-profit subtotal or derived from compatible, complete consolidated revenue and cost-of-revenue operands under separately approved source and calculation rules.
- Negative Gross Profit is valid and must not be converted to zero or an absolute value.
- Gross Profit is unavailable when the issuer's accounting presentation does not support a defensible, comparable gross-profit concept.
- Do not assume conventional Gross Profit is meaningful for banks, insurers or other financial institutions. Do not manufacture Gross Profit to populate a scoring criterion.

#### Reported source eligibility

A reported Gross Profit subtotal requires verified economic meaning and consolidated scope.

The subtotal does not have to appear on a primary face statement. It may qualify when reliable filing evidence establishes:

- Economic meaning
- Consolidated scope
- Reporting period
- Currency and unit
- Source provenance
- Accounting-framework and presentation compatibility

Source location alone does not determine eligibility. Tag names and labels are candidate evidence only; they do not establish eligibility.

Preserve the exact reported value and sign, source concept, filing accession/document, period, context, source observation version and any reviewed transformation or mapping provenance.

#### Derived calculation boundary

A derived Gross Profit amount requires separately approved:

- Revenue semantics
- Cost of Revenue semantics
- Compatible complete operands
- Currency/unit compatibility
- Period and consolidated-scope compatibility
- Accounting-framework comparability
- Sign treatment
- Exact decimal arithmetic

The potential formula remains:

`grossProfit = revenue - costOfRevenue`

This formula is not an implementation approval.

Cost of Revenue requires its own semantic approval before any derived Gross Profit calculation is authorized. It is not a prerequisite for an independently verified reported Gross Profit subtotal.

Cost of Revenue's definition, eligible direct-cost concepts, completeness, sign normalization, industry treatment and IFRS/US-GAAP reconciliation remain unresolved.

#### Reported and derived revisions

Reported and derived Gross Profit revisions must remain distinct.

- A reported subtotal requires verified meaning and scope.
- A derived amount requires approved Revenue and Cost of Revenue operands.
- Neither origin automatically supersedes the other.
- Tag names, source priority or the existence of a formula do not establish eligibility or selection.
- Reconciliation and selection remain deferred.

#### Discontinued-operation and period scope

Complete consolidated presentation does not automatically require discontinued operations to be included.

The revenue and cost operands must have demonstrably equivalent presentation scope. If one operand is continuing-only or discontinued-only and the complete consolidated scope cannot be established, Gross Profit is unavailable.

Gross Profit is a duration metric. Preserve actual annual and quarterly period boundaries and YTD values. YTD amounts must not be substituted for standalone quarters. A standalone quarter may be derived only under separately approved period rules.

Preserve source currency, unit and sign. Do not mix currencies or units, perform implicit FX conversion or apply a blanket sign transformation. Use exact decimal arithmetic for approved derived calculations and preserve raw observations and complete operand provenance.

Source mappings, Cost of Revenue semantics, derived calculations, reported-versus-derived selection, Gross Margin, scoring, ranking and implementation remain deferred.

### 1.7 Approved Cost of Revenue semantic definition

The following Cost of Revenue semantics are approved for documentation purposes. They do not approve source concepts, mappings, component aggregation, sign normalization, Gross Profit derivation, Gross Margin or implementation.

- **`costOfRevenue`:** The issuer's complete direct costs associated with the recognized revenue included in its applicable consolidated accounting presentation for the reporting period.
- The issuer's evidenced accounting presentation controls eligibility. Economic intuition or expense labels alone are insufficient.
- Cost of Revenue is duration-based and must represent complete, compatible consolidated direct costs, not segment sums or uneliminated intersegment amounts.
- A complete issuer-disclosed direct-cost subtotal may qualify outside primary statements when filing evidence establishes complete meaning, consolidated scope, period, currency/unit and provenance.

#### Function versus nature of expense

Where expenses are presented by function, direct-cost categories may include issuer-presented cost of sales, cost of goods, cost of services or other complete direct-cost functions. This remains subject to filing evidence and is not established by a tag name or label.

Where expenses are presented by nature, expenses may be identified by materials, employee benefits, depreciation, hosting or other nature categories. Do not independently allocate those categories into Cost of Revenue without a complete issuer-disclosed direct-cost subtotal or a separately approved reconciliation.

No nature-of-expense allocation or reconciliation is approved now.

#### Presentation-based inclusion

The issuer's presentation determines whether an amount is included.

Depreciation, amortization, distribution, fulfillment, stock-based compensation, restructuring and impairment amounts may qualify only when reliable filing evidence establishes inclusion in the issuer's complete direct-cost presentation.

Expenses presented separately from Cost of Revenue must not automatically be included merely because they appear economically related to revenue.

The following remain excluded unless filing evidence establishes inclusion:

- SG&A
- R&D
- General corporate overhead
- Broad sales and marketing expense
- Interest
- Taxes
- Restructuring or impairment not presented as direct cost
- Discontinued-operation-only or continuing-operation-only components that cannot be reconciled to the compatible complete consolidated scope

#### Reported evidence and completeness

A reported Cost of Revenue subtotal may qualify when filing evidence establishes:

- Complete meaning
- Consolidated scope
- Reporting period
- Currency and unit
- Source filing, accession and document/fact location
- Context and applicable dimensions
- Accounting framework
- Presentation basis
- Sign and scale
- Source observation and provenance

A tag or label alone is insufficient. Source location alone does not determine eligibility.

A complete issuer-disclosed subtotal is reported evidence, not automatically a derived Cost of Revenue amount. Any transformation or aggregation of a subtotal or component fact requires separate approval.

Consolidated completeness requires:

- No double-counting of consolidated and segment amounts
- No inclusion of uneliminated intersegment amounts as consolidated cost
- No independent summation of partial or overlapping direct-cost facts
- No reconstructed allocation of nature-of-expense categories
- Compatible revenue/cost scope and presentation
- Compatible continuing/discontinued-operation scope
- Compatible framework and period
- Verified currency/unit and sign

#### Period compatibility

Actual reporting-period start and end dates, fiscal-year boundaries and period duration control period compatibility.

Filing dates and accession information are retained as provenance and may help establish filing or restatement precedence, but must not substitute for reporting-period boundaries.

Preserve annual, standalone-quarter and cumulative YTD facts separately. YTD Cost of Revenue must not be substituted for standalone-quarter Cost of Revenue. Standalone-quarter derivation requires separately approved period rules and compatible issuer, scope, framework, source concept, currency/unit and dimensions.

#### Signs and provenance

Preserve exact raw source values and signs.

A future reviewed sign normalization may produce a positive expense magnitude only through explicit, versioned transformation provenance. It must retain the raw value/sign, transformation identifier and version, method and parameters, source fingerprint and source observation links.

No blanket negate, absolute value, sign-inference or typography-based transformation is approved. No source sign may be silently changed.

#### Industry scope

Cost of Revenue must not be manufactured for banks, insurers or other financial institutions.

Do not force interest expense, loan losses, claims or benefits into conventional Cost of Revenue. It remains unavailable unless reliable issuer-specific filing evidence establishes a complete and defensible direct-cost presentation compatible with the issuer's revenue.

#### Discontinued operations and report/derived boundaries

Cost of Revenue must use presentation scope compatible with the corresponding Revenue operand.

Complete consolidated Cost of Revenue is the normal basis where comparable complete consolidated values are available. Continuing-operation-only or discontinued-operation-only costs are not substitutes unless separately defined and reconciled.

Reported and derived Cost of Revenue revisions must remain distinct. A derived amount requires separately approved definitions, eligible direct-cost concepts or complete disclosed evidence, sign rules, scope, periods, currency/unit, exact decimal arithmetic and complete operand provenance.

#### Gross Profit interaction

Derived Gross Profit may use Cost of Revenue only after Cost of Revenue semantics, Revenue compatibility, source eligibility or complete issuer-disclosed evidence, period/scope/framework compatibility and exact derivation rules are approved.

An independently verified reported Gross Profit subtotal does not require a derived Cost of Revenue amount.

Cost of Revenue source mappings, component aggregation, nature-of-expense allocation, sign normalization, derived Gross Profit, Gross Margin, reported-versus-derived selection, ranking, scoring and implementation remain deferred.

### 1.8 Approved Operating Expenses semantic definition

The following Operating Expenses semantics are approved for documentation purposes. They do not approve source concepts, mappings, component aggregation, sign normalization, derived calculations or implementation.

- **`operatingExpenses`:** The issuer's complete reported consolidated operating-expense subtotal for the reporting period under its applicable accounting presentation.
- The issuer must disclose a complete subtotal whose meaning and relationship to Cost of Revenue are established by its accounting presentation.
- A label such as "Operating expenses" alone is insufficient. A tag or superficially similar subtotal does not qualify without verified economic meaning, scope and filing evidence.
- It represents broader operating expenses outside direct Cost of Revenue.
- It is not SG&A, R&D, sales and marketing, general and administrative expense, Cost of Revenue, operating income or net income.

#### Reported-only status

Operating Expenses is reported-only for the canonical metric.

It must not be derived from:

- SG&A
- R&D
- Sales and marketing
- General and administrative expense
- Cost of Revenue
- Operating Income
- Gross Profit
- Stock-based compensation
- Restructuring or impairment
- Other partial operating-expense facts

If no complete, compatible issuer-reported subtotal is available, Operating Expenses is unavailable. Missing or incomplete evidence must not be estimated or reconstructed.

Component aggregation and nature-of-expense allocation are not approved.

#### Adjusted and management-defined substitutes

Adjusted operating expenses and management-defined or non-GAAP operating-expense subtotals do not qualify as canonical `operatingExpenses`, including subtotals that exclude stock-based compensation, restructuring, acquisition-related charges or other operating charges.

They may remain separate future candidates with their own reconciliations and identities. They must not be substituted for the issuer's reported Operating Expenses metric.

#### Unusual operating charges

A complete reported Operating Expenses subtotal retains unusual, restructuring, impairment, acquisition-related and other operating charges when they are included in that issuer's reported subtotal.

No exclusion or normalization is permitted under this metric definition. The canonical metric must not be converted into an adjusted earnings-style expense measure.

#### Scope and presentation

The initial metric is limited to:

- Consolidated scope
- Complete reporting period
- Applicable accounting framework
- Complete issuer-reported operating-expense presentation
- Compatible relationship to Cost of Revenue
- Verified currency/unit
- Compatible discontinued-operation presentation

Segment-only or parent-only expenses must not enter the consolidated metric.

The issuer's function-versus-nature presentation basis must remain as source/interpretation metadata. It does not automatically create an approved canonical `dimensionsKey` value.

Where expenses are presented by function, a complete issuer-disclosed operating-expense subtotal may be eligible under the issuer's presentation.

Where expenses are presented by nature, operating-expense categories must not be independently combined. A complete issuer-disclosed subtotal or a separately approved reconciliation is required.

#### Cost of Revenue boundary

Operating Expenses must exclude direct Cost of Revenue.

Cost of Revenue and Operating Expenses must not overlap or be recombined without an approved presentation and formula rule.

Do not derive Operating Expenses from:

`grossProfit - operatingIncome`

Gross Profit and Operating Income may have compatible scope while still leaving operating-expense scope incomplete or non-additive.

#### Period comparability

Annual and quarterly facts may qualify, but their expense classification and subtotal definition must remain compatible.

Actual reporting-period start/end dates, fiscal-year boundaries and duration control compatibility.

Filing dates and accession information remain provenance and precedence evidence, not reporting-period boundaries.

YTD Operating Expenses must not be substituted for standalone-quarter Operating Expenses. Changes in expense classification or reporting presentation must be disclosed and reviewed rather than silently treated as comparable history.

#### Sign and currency

Preserve exact raw values and signs. No blanket sign normalization or absolute-value transform is approved.

Require verified reporting currency and monetary unit. No implicit FX conversion or incompatible-unit subtraction is approved.

A future sign normalization would require a separately reviewed source concept, explicit transformation, version, source observations and raw-sign preservation.

#### Discontinued and financial institutions

Continuing-operation-only or discontinued-operation-only expense amounts are not substitutes for complete consolidated Operating Expenses unless presentation comparability is separately established.

Do not assume conventional Operating Expenses for banks, insurers or other financial institutions. If filing evidence does not establish a complete comparable subtotal, Operating Expenses is unavailable.

Do not manufacture a financial-institution operating-expense value for scoring, ranking or valuation consistency.

#### Source evidence and deferrals

Qualifying reported evidence must preserve:

- Complete source subtotal and meaning
- Filing accession/document/fact location
- Consolidated scope
- Reporting-period boundaries
- Currency/unit and sign
- Accounting framework
- Presentation basis
- Source observation and provenance
- Any restatement or filing-precedence evidence

Source mappings, component aggregation, nature-of-expense allocation, sign normalization, derivation, reported-versus-derived selection, Operating Income derivation, Gross Profit derivation, Gross Margin, scoring, ranking, valuation and implementation remain deferred.

### 1.9 Approved Interest Expense semantic definition

The following Interest Expense semantics are approved for documentation purposes. They do not approve source concepts, mappings, component aggregation, sign normalization, derived calculations or implementation.

- **`interestExpense`:** Interest expense recognized by the issuer for the reporting period, as established by its applicable accounting framework and complete consolidated financial reporting presentation. It includes interest costs that the issuer identifies and presents as interest expense, subject to verified scope, accounting treatment, period, currency, unit and provenance. The metric does not assume that all financing costs, borrowing costs, lease-related costs or other expenses are necessarily included.

The issuer's evidenced accounting presentation controls eligibility — consistent with the existing SPDE approach for Operating Income and Operating Expenses. A tag name, label, or list of predetermined financing instruments does not by itself establish eligibility.

#### Reported source eligibility

A reported Interest Expense subtotal requires verified economic meaning and consolidated scope. It may qualify outside a primary face statement when reliable filing evidence establishes:

- Economic meaning
- Consolidated scope
- Reporting period
- Currency and unit
- Source provenance
- Accounting-framework and presentation compatibility

Source location alone does not determine eligibility. Tag names and labels are candidate evidence only; they do not establish eligibility.

Preserve the exact reported value and sign, source concept, filing accession/document, period, context, source observation version and any reviewed transformation or mapping provenance.

#### Gross versus net interest expense

Canonical `interestExpense` is gross interest expense — interest recognized as expense, not reduced by interest income.

| Presentation | Treatment |
|---|---|
| Gross interest expense reported separately | Potentially eligible, subject to scope and presentation evidence |
| Interest income and interest expense reported separately | Interest expense may qualify independently |
| Only net interest expense reported | Not eligible as gross interest expense |

- A reported net-interest figure is not interchangeable with gross interest expense.
- No gross amount may be reconstructed by adding interest income unless a separate derivation policy is approved.
- A net figure may be preserved as source evidence, but cannot be assigned to `interestExpense` as though it were gross.
- `interestIncome` is not a current catalog key and is not part of this metric.
- No automatic netting of interest income against interest expense.

#### Interest expense versus cash interest paid

Interest expense (accrual, income statement / DURATION) and cash interest paid (cash-flow statement) are distinct measures. They may differ materially due to accrued but unpaid interest, capitalized interest, or payment timing. Cash interest paid is not a proxy for interest expense. Any future cash-interest-paid metric would need its own definition, key, mapping and approval.

#### Lease interest and other financing components

Lease-related interest is not automatically included in, or excluded from, canonical interest expense. Eligibility depends on the issuer's accounting framework and evidence establishing whether the reported interest expense includes the relevant lease-interest component. Lease interest must not be independently added to or removed from reported interest expense without an approved semantic and derivation policy.

Other financing components (commitment fees, amortization of debt issuance costs, letter-of-credit fees, etc.) are not automatically included.

#### Capitalized interest

Interest capitalized into an asset is not included in current-period interest expense solely because it was incurred. Its subsequent accounting treatment does not authorize automatic inclusion in or adjustment of interest expense. If the issuer separately discloses capitalized interest, preserve it as separate evidence. Do not add capitalized interest to reported interest expense to construct a broader borrowing-cost measure.

Any relationship between interest expense, capitalized interest, and CapEx remains deferred; CapEx itself excludes noncash additions and is separately defined.

#### Conventional businesses versus financial institutions

For conventional non-financial businesses, financing interest is generally outside Operating Income; interest expense is typically reported below operating profit (or in a separate financing section). For banks, insurers and other financial institutions, interest may be part of ordinary operations, and issuer-specific filing evidence is required to establish treatment.

No convention-based assumptions: the metric definition does not change by issuer type, but eligibility and presentation evidence must be issuer-specific. Interest expense must not be manufactured for issuers that do not report a comparable concept.

#### Consolidated scope and discontinued-operation treatment

Initial scope is consolidated only. Segment-only, parent-only, or continuing-operation-only facts do not automatically qualify as consolidated interest expense.

A continuing-operations presentation may qualify where filing evidence establishes that it represents the complete consolidated amount under the applicable reporting presentation and the approved scope policy. A fact explicitly limited to a subset of consolidated operations does not qualify as a substitute.

Discontinued-operation treatment must be identified and comparable across periods. Continuing-operation-only or discontinued-operation-only observations are not substitutes unless comparability is separately established. Parent-only facts never qualify for consolidated scope.

Diagnostics: Do not invent new error codes by analogy. Keep the existing distinction between known parent-only scope, continuing-only scope, unavailable context, and ambiguous context. Any new diagnostic requires separate approval.

#### Reporting periods, YTD normalization and TTM classification

`interestExpense` is a DURATION metric. Preserve annual and standalone-quarter facts separately. YTD (cumulative) observations are cumulative, not standalone quarters. YTD values must not be substituted for standalone quarters.

Standalone-quarter derivation (e.g., Q2 = YTD(6M) − YTD(3M)) is permitted only under the approved compatibility conditions: same issuer and metric; compatible consolidated scope and dimensions; compatible source concept and accounting framework; same currency and unit; matching fiscal-year start and compatible reporting boundaries; exact decimal arithmetic. Preserve both reported and derived observations. Prefer an eligible reported standalone quarter over a derived equivalent.

TTM interest expense classification is deferred — approval of this definition does not authorize TTM calculation. TTM interest coverage ratios and related derived metrics are deferred.

#### Currency, units and sign conventions

Verified monetary currency and XBRL unit required (e.g., USD); currency established from filing evidence, not ticker/exchange/assumption. Preserve source scaling and decimals exactly. No implicit FX conversion; no mixing of currencies or incompatible units.

Preserve exact raw source values and signs (sign convention PRESERVE_REPORTED_SIGN per catalog seed). An expense represented as a negative value in one filing and a positive value in another must not automatically be considered a semantic conflict. The sign and presentation basis need to be assessed against the underlying filing evidence.

Any future sign transformation must be explicit, versioned, auditable, and retain the raw observation — no blanket `abs()` or typography-based inference.

#### Compatibility with Operating Income

For conventional non-financial businesses, financing interest is generally outside Operating Income; interest expense is therefore typically not a component of operating profit and should not be double-counted if an operating bridge is later built from Gross Profit minus Operating Expenses. For financial institutions, interest may be inside operating profit per issuer-specific evidence.

Any future interest-coverage calculation requires compatible periods, scope, currency, units; explicit derivation rules; and separate approval. This review does not authorize any coverage ratio, scoring weight, or valuation use.

#### Source evidence and unresolved US-GAAP/IFRS differences

US-GAAP candidate concepts: `us-gaap:InterestExpenseNonOperating`, `us-gaap:InterestAndDebtExpense` — may differ in included finance costs and presentation. IFRS: no current mapping. No IFRS interest-expense mapping is proposed or approved. The two US-GAAP candidates should not be treated as interchangeable merely because they both contain interest-related terminology.

Interest expense is not in the approved Stage 1 pilot cohort. No filing-level evidence for interest expense has been validated under this project.

#### Deferred mappings, implementation, scoring and valuation

All SEC/IFRS source-concept mappings remain candidates. No mapping approval is part of this semantic review. Parser/resolver implementation, source mapping code, schema or database changes, derivation of interest expense from other facts, cash interest paid metric, interest income metric, net interest metric, lease-interest inclusion decision pending filing evidence, interest-coverage ratios, scoring/valuation usage, Canadian SEDAR+ coverage, and TTM interest expense are all deferred.


## 2. Audit of the existing implementation


### 1.10 Approved Depreciation and Amortization semantic definition

The following `depreciationAndAmortization` semantic policy is approved for documentation purposes. This approval establishes the canonical accounting definition and eligibility rules only. It does not approve source concepts, mappings, parser/resolver changes, aggregation implementation, sign normalization, derived calculations, or other implementation.

#### Canonical definition

`depreciationAndAmortization` represents depreciation and amortization expense recognized in profit or loss by the issuer for the reporting period, under its applicable accounting framework and complete consolidated financial reporting presentation.

Filing evidence must establish, as applicable, the accounting nature of the amount, recognition in profit or loss, reporting period and duration, consolidated scope, composition, currency, unit, scaling, reported sign, and provenance. The issuer's evidenced accounting presentation controls. A taxonomy tag, label, or predetermined asset-category list alone is insufficient.

The metric is reported-only. No estimation, allocation, reconstruction, or inference from unrelated financial statement amounts is permitted.

#### Eligible reported observations

A complete consolidated D&A amount reported on the income statement may qualify. A complete consolidated note disclosure may also qualify when filing evidence establishes that it represents D&A expense recognized in profit or loss for the reporting period and the complete consolidated scope.

Separately disclosed depreciation and amortization components may be retained as distinct observations. They may contribute to a combined canonical amount only when the filing establishes that they are complete, mutually exclusive, compatible in accounting basis and recognition, for the same period and scope, in compatible currency and units, and reconciled or otherwise supported as components of the same measure. Otherwise, preserve them separately.

A partial expense category, asset balance movement, capitalized expenditure, or incomplete note disclosure does not qualify as the complete canonical metric.

Preserve the exact reported value and sign, source concept, filing accession/document, period, context, source observation version, and any reviewed transformation or mapping provenance.

#### Cash-flow statement presentation and reconciliation

Statement location alone does not determine eligibility. A cash-flow statement D&A adjustment may provide evidence of canonical D&A when the issuer explicitly reconciles it to depreciation and amortization expense recognized in profit or loss and the composition, period, and consolidated scope are compatible.

A cash-flow adjustment without sufficient evidence of composition, scope, period, or relationship to recognized P&L expense is not automatically eligible. An adjustment containing other non-canonical items, or one that cannot be reconciled to the canonical definition, is ineligible.

Canonical D&A eligibility and EBITDA operand eligibility remain separate. Establishing that a cash-flow adjustment represents recognized D&A expense does not automatically approve it as an EBITDA operand.

#### Capitalization versus subsequent expense recognition

Depreciation or amortization capitalized into an asset is not current-period D&A expense solely because the expenditure occurred during that period. Depreciation or amortization recognized as expense in a subsequent period may qualify in that subsequent period when supported by filing evidence. The original capitalized expenditure must not be added again or used to reconstruct subsequent expense.

Any relationship between D&A expense, capitalized D&A, and CapEx remains deferred.

#### Completeness, embedded amounts, and estimation prohibition

D&A embedded within Cost of Revenue, Operating Expenses, occupancy, equipment, premises, technology, administrative, or other expense categories must not be estimated or independently allocated. D&A must not be reconstructed from PP&E or intangible-asset balance changes, asset additions, ratios, or unreconciled cash-flow adjustments.

This prohibition applies equally to financial institutions. Their expense categories must not be used to estimate D&A. If the issuer does not separately disclose or otherwise establish the recognized amount, the canonical metric remains unavailable.

#### Depletion and intangible amortization

Depletion is not automatically included in canonical D&A. A separately reported depletion expense does not qualify merely because it is related to asset consumption. If the issuer explicitly defines a combined depreciation, amortization, and depletion measure, preserve that composition as a qualification. If the composition is ambiguous, do not silently represent it as conventional D&A.

Intangible amortization may qualify when the issuer's reporting establishes that it is amortization expense recognized in profit or loss for the reporting period. Capitalized intangible expenditure and asset-balance movements are not substitutes for recognized expense.

#### Consolidated scope and discontinued operations

The initial canonical scope is the complete consolidated reporting presentation. Parent-only, segment-only, and partial-category observations do not substitute for complete consolidated D&A.

Continuing-operations-only amounts are not interchangeable with complete consolidated amounts that include discontinued operations. Discontinued-operations-only amounts must remain separately identified. Do not combine continuing and discontinued amounts unless the issuer establishes compatible composition, scope, and period. Do not infer missing discontinued-operation D&A from other financial statement information.

#### Aggregation, component reconciliation, and double-counting

Prefer a complete eligible issuer-reported combined D&A total over aggregating its underlying components.

Separate depreciation and amortization components may be aggregated only when they are complete for the intended consolidated scope, mutually exclusive, compatible in accounting recognition and presentation, for the same reporting period, in compatible currencies and units, and reconciled or otherwise supported as components of the same total.

Never add a reported combined total to its underlying components. For example, if depreciation is 100, amortization is 30, and the issuer also reports combined D&A of 130, the canonical amount is 130, not 260. Retain components for reference without adding them to the total.

If components overlap, are incomplete, cannot be reconciled, or use incompatible scopes or periods, do not aggregate them. If the reported total and components do not reconcile, preserve the discrepancy for review; do not silently reconstruct a replacement amount.

Any future aggregation must preserve original observations, filing/source locations, component definitions, periods, scopes, currencies, units, aggregation rationale, and reconciliation evidence. No aggregation implementation is authorized by this semantic approval.

#### Reporting periods and duration classification

`depreciationAndAmortization` is a DURATION metric. Preserve annual, standalone-quarter, and year-to-date observations as distinct reporting durations. YTD observations are cumulative and must not be substituted for standalone quarters.

Any future standalone-quarter derivation by subtracting cumulative observations requires evidence of the same issuer and metric, compatible consolidated scope, equivalent component composition and presentation basis, the same accounting/reporting basis, currency and unit, fiscal-year start and compatible reporting boundaries, and no material presentation change that invalidates subtraction. Exact decimal arithmetic and full source/derivation provenance are required. Prefer an eligible reported standalone quarter. If comparability is not established, do not subtract. Such derivation remains deferred.

TTM D&A remains deferred. If considered in a future proposal, it remains a duration-based measure, not an instant value.

#### Currency, units, sign, and precision

Verify currency, unit, scaling, and sign from filing evidence. Preserve raw reported values, signs, and decimal precision. Do not use implicit FX conversion, mix incompatible units or currencies, apply blanket absolute values, infer expense signs from typography, or silently convert signs. Any future transformation must be explicit, versioned, documented, auditable, and retain the raw observation.

#### Canonical D&A versus EBITDA operand eligibility

Canonical D&A eligibility does not imply EBITDA operand eligibility. A future EBITDA operand must additionally be demonstrably included in or reconciled to the corresponding Operating Income presentation; use a compatible and eligible Operating Income observation; match issuer, consolidated scope, period, accounting basis, currency, and unit; establish a validated positive add-back magnitude; and apply explicit, auditable sign treatment. Overlapping or duplicated components are prohibited.

This semantic approval does not authorize an EBITDA calculation, operand-selection rule, coverage ratio, scoring weight, or valuation use.

#### Taxonomy and source evidence

Potential SEC and IFRS taxonomy concepts remain candidates only. Before any future mapping proposal, review the concept's formal definition, data type, reporting-period characteristics, unit/currency, consolidated and dimensional scope, D&A/depletion composition, whether it represents P&L expense or a cash-flow adjustment, applicability to the issuer's reporting context, and actual filing presentation evidence.

A matching tag or label is not mapping approval. No source concept is approved by this semantic decision. No filing-level D&A mapping evidence is approved here.

#### Deferred matters and approval boundary

SEC/IFRS source mappings, Canadian SEDAR+ source identification, parser/resolver implementation, schema/database changes, ingestion/normalization, automated aggregation, standalone-quarter derivation, TTM, cash-flow add-back substitution, EBITDA calculations and operand selection, CapEx relationships, financial-institution expense-category estimation, scoring, valuation, and investment-decision use remain deferred.

This is semantic approval only. Each mapping or implementation area requires separate review and authorization.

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

The existing shape can represent the proposed dimensions, values, currencies and source-observation provenance; this proposal does not identify a schema change as a prerequisite. The approved design keeps full metric definitions and formulas in version-controlled application configuration and persists deployed runtime definitions/mappings in the existing catalog tables. The current schema has no definition text, formula/source requirements, history relevance, essentiality, catalog version or mapping-registry version fields. `expectedPeriodKind`, `valueKind` and related catalog fields are strings rather than constrained enums. During implementation, verify whether the existing revision metadata and `derivationParameters` are sufficient to preserve the deployed catalog/mapping versions; propose only additive schema work if reproducibility cannot otherwise be met.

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
| `totalAssets` | Complete issuer-reported total-assets balance at the actual reporting date. Preserve consolidated versus issuer-only scope; unknown scope is not presumed consolidated. Prefer the complete reported total; no component reconstruction or overlapping aggregation. | INSTANT | CURRENCY_AMOUNT |
| `totalLiabilities` | Complete issuer-reported total-liabilities balance at the actual reporting date. Preserve consolidated versus issuer-only scope; total liabilities are not interest-bearing debt and cannot substitute for Debt/Total Debt. No component reconstruction. | INSTANT | CURRENCY_AMOUNT |
| `totalEquity` | Complete issuer-reported consolidated total equity including NCI where required. Parent-attributable equity is a distinct, non-substitutable measure. Preserve attribution; no reconstruction or aggregation of overlapping components. | INSTANT | CURRENCY_AMOUNT |
| `currentAssets` | Current assets | INSTANT | CURRENCY_AMOUNT |
| `currentLiabilities` | Current liabilities | INSTANT | CURRENCY_AMOUNT |
| `sharesOutstanding` | Issuer-reported point-in-time outstanding share count for the identified issuer, share class and measurement date. Exclude treasury shares; distinguish issuer shares from ADR/depositary-receipt/CDR or other traded-instrument units. Do not substitute weighted-average shares. | INSTANT | SHARE_COUNT |
| `debt` | Debt | INSTANT | CURRENCY_AMOUNT |
| `totalDebt` | Total debt | INSTANT | CURRENCY_AMOUNT |
| `dividendsPaid` | Cash dividends actually paid during the period. Preserve class and cash-flow classification; declaration without payment and noncash distributions are not substitutes. Prefer a complete reported total; generic and class-specific facts must not overlap or be double-counted. Preserve raw sign; no blanket ABS() or automatic reversal. | DURATION | CURRENCY_AMOUNT |
| `shareRepurchases` | Cash consideration paid for the issuer's own share repurchases. Preserve share class and gross cash-spend identity; do not infer from share-count or equity changes, net against issuance, or substitute noncash cancellations/retirements. | DURATION | CURRENCY_AMOUNT |
| `stockBasedCompensation` | Complete share-based compensation expense recognized in P&L. A cash-flow noncash add-back is not automatically equivalent. Functional, award-type, employee-group and other components are supporting evidence only and cannot be aggregated or reconstructed, even if complete. Do not substitute cash-flow add-backs, award values or withholding activity for recognized expense. | DURATION | CURRENCY_AMOUNT |
| `researchAndDevelopment` | Research and development expense recognized in P&L. Exclude capitalized development expenditure/assets; a combined disclosure is ineligible unless the P&L expense component is separately established. No inference from cash expenditures or asset additions. | DURATION | CURRENCY_AMOUNT |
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
| `revenue` | `RevenueFromContractWithCustomerExcludingAssessedTax`, `Revenues`, `SalesRevenueNet`, `SalesRevenueGoodsNet` | `Revenue` | Candidate concepts only. Preserve distinct net-sales and total-revenue presentations. A mapping still needs taxonomy-definition, filing-presentation, context and scope validation. `netSales` is not yet a production catalog key. |
| `grossProfit` | `GrossProfit` | `GrossProfit` | A reported subtotal; not universal in statement presentation. |
| `operatingIncome` | `OperatingIncomeLoss` | `OperatingProfitLoss` | Do not assume every IFRS operating-profit concept has the same scope as US-GAAP operating income. |
| `netIncome` | `NetIncomeLoss`, `ProfitLoss`, `NetIncomeLossAttributableToParent` | `ProfitLoss` | Candidate concepts only. Parent-attributable and total consolidated profit can differ. Do not classify these tags universally from names alone; separate `netIncome` and `netIncomeAttributableToParent` and require filing evidence. |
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
| `debt` | `ShortTermBorrowings`, `LongTermDebtCurrent`, `LongTermDebtNoncurrent`, `LongTermDebtAndFinanceLeaseObligationsCurrent`, `LongTermDebtAndFinanceLeaseObligationsNoncurrent`, `LongTermDebtAndCapitalLeaseObligationsCurrent`, `LongTermDebtAndCapitalLeaseObligationsNoncurrent` | None | The first three are borrowing concepts by their configured names; the four combined debt/lease concepts are mixed and are not eligible for standard debt without filing-level component evidence. |
| `dividendsPaid` | `PaymentsOfDividendsCommonStock`, `PaymentsOfDividendsPreferredStockAndPreferenceStock` (`class=preferred`), `PaymentsOfDividends` | None | Generic and class-specific tags can overlap; configured priorities are not a substitute for confirming the statement context. |
| `shareRepurchases` | `PaymentsForRepurchaseOfCommonStock`, `PaymentsForRepurchaseOfEquity` | None | Reported outflow scope and class need review. |
| `stockBasedCompensation` | `ShareBasedCompensation`, `ShareBasedPaymentExpense` | None | Similar labels may reflect cash-flow add-back versus recognized compensation expense; validate before treating as one measure. |
| `researchAndDevelopment` | `ResearchAndDevelopmentExpense` | None | Current adapter does not provide equivalent IFRS coverage. |
| `interestExpense` | `InterestExpenseNonOperating`, `InterestAndDebtExpense` | None | These concepts may differ in included finance costs and presentation. |
| `totalDebt`, `ebitda`, `freeCashFlow` | None | None | The definitions are currently returned as unavailable; they are not currently derived by the adapter. |

The extraction list and mapping seed duplicate source-concept knowledge in separate code locations. The runtime seed uses insert-if-missing upserts, preserving configured entries; this is desirable for configuration safety, but it means source changes need controlled catalog operations and drift checks rather than silent reset behavior. The proposed mapping registry in section 4 becomes the single version-controlled authority; provider adapters and normalization must not maintain competing tag-to-key lists.

#### Company Facts scope and debt-mapping limits

The [SEC EDGAR API documentation](https://www.sec.gov/edgar/sec-api-documentation) describes Company Facts as containing facts tagged with non-custom taxonomies that apply to the entire filing entity. For a response from this official endpoint, that guarantee is sufficient to record the source-level claim `appliesTo=ENTIRE_FILING_ENTITY` and to treat the fact as entity-wide rather than segment-specific. It is not a guarantee that the value comes from the registrant's consolidated financial statements: “entire filing entity” identifies the entity to which the fact applies, not whether the reported context is consolidated or a separate parent-only presentation. The guarantee also does not establish parent/NCI attribution.

Accordingly, do not repeat filing-level checks merely to establish the endpoint's stated non-custom/entity-wide applicability. Filing-level evidence is still required before assigning the canonical `scope=consolidated`, using a metric whose definition requires consolidated statements, or resolving parent-only versus consolidated attribution. The endpoint's guarantee alone is not enough for those decisions. Where consolidated scope is not established, retain `scope=unknown` or leave the fact raw with a diagnostic; never encode unknown scope as `{}`. A Company Facts omission also does not establish that a custom-tagged or segment-specific fact is absent from the filing.

The current `SecXbrlFact` model reads `val`, `unit`, `start`, `end`, `fy`, `fp`, `form`, `filed` and `accn`. It does not read XBRL `contextRef`, dimensions/axes/members or `frame`; extraction sets `sourceDimensionsJson` to `null`, and persistence stores `frame` as `null`. Accession metadata identifies a filing but not the context that supplied the value. The current mappings generally omit scope and canonicalize otherwise-un-dimensioned facts to `{}`; the normalizer does not obtain scope evidence from Company Facts. Existing normalized identities therefore do not prove consolidated scope.

For any fact assigned `scope=consolidated`, match the Company Facts observation to the accession's filing-level XBRL data using taxonomy/tag, unit, period and exact numeric value after applying the filing's XBRL transformations, scale and sign. Numeric equality is only a candidate-match condition, not scope evidence. Resolve each candidate's `contextRef` and compare the context entity identifier, period, explicit/typed dimensions, inline fact location and statement/presentation role. This is how the resolver distinguishes facts whose concept, period, unit and numeric value are identical but whose contexts or statement roles differ. Do not choose by `contextRef` spelling, document order or first match.

Assign consolidated scope only when filing evidence uniquely attributes the fact to the issuer's consolidated statements. If multiple candidates remain and the evidence does not prove one unique attribution, preserve every candidate context and leave the assessment unresolved. A positively identified parent-only fact is not an unknown-context case: it must not be classified as consolidated and must receive the distinct assessment reason `PARENT_ONLY_SCOPE_UNSUPPORTED`. Unavailable, missing or ambiguous context uses its own reason. Segment facts remain distinct and are not normalized in Phase 1. This lookup is not present in the current adapter.

This resolver requires accession-level filing-document retrieval and parsing of Inline XBRL facts, referenced contexts, and statement/presentation evidence; Company Facts alone cannot provide these discriminators. Read `contextRef` from each matching inline fact element and resolve it to the XBRL context with that identifier; resolve `unitRef` similarly. Preserve the fact's source location. Establish statement/presentation role from filing structure and relevant presentation evidence, not from a label or `contextRef` alone. The current SEC client exposes JSON retrieval only, and no filing-context parser is currently identified in the API dependencies. Select or add a maintained parser only after validating that it preserves the required raw fact, context, dimensions and statement-location evidence. Do not substitute label matching, document order or a numeric-only match.

#### Filing-context provenance representation

The existing `FinancialObservationVersion` schema has `sourceDimensionsJson`, `periodStart`/`periodEnd`, `frame`, `accessionNumber` and `sourceUrl`, but no typed `contextRef` or XBRL context entity identifier. No migration is required if Phase 1 uses `sourceDimensionsJson` as a versioned **immutable source-context envelope** (not as a bare dimensions map) with this shape:

```json
{
  "schemaVersion": 1,
  "sourceApplicability": {
    "provider": "SEC_COMPANYFACTS",
    "apiDocumentationUrl": "https://www.sec.gov/edgar/sec-api-documentation",
    "taxonomyType": "NON_CUSTOM",
    "appliesTo": "ENTIRE_FILING_ENTITY"
  },
  "matchedFact": {
    "taxonomy": "us-gaap",
    "tag": "ConceptName",
    "unit": "USD",
    "valueDecimal": "123.45",
    "period": {
      "kind": "DURATION",
      "startDate": "YYYY-MM-DD",
      "endDate": "YYYY-MM-DD"
    }
  },
  "filingDocument": {
    "accessionNumber": "accession-number",
    "url": "https://www.sec.gov/Archives/edgar/data/..."
  },
  "xbrlContextCandidates": [
    {
      "contextRef": "context-id",
      "entityIdentifier": {
        "scheme": "entity-identifier-scheme",
        "value": "entity-identifier"
      },
      "period": {
        "kind": "DURATION",
        "startDate": "YYYY-MM-DD",
        "endDate": "YYYY-MM-DD"
      },
      "dimensions": [
        {
          "axis": "taxonomy:AxisName",
          "kind": "EXPLICIT",
          "member": "taxonomy:MemberName"
        }
      ],
      "inlineFactEvidence": {
        "name": "taxonomy:ConceptName",
        "contextRef": "context-id",
        "unitRef": "unit-id",
        "rawValue": "12345",
        "format": "ixt:num-dot-decimal",
        "scale": 2,
        "sign": null,
        "decimals": "-3"
      },
      "statementEvidence": {
        "documentLocation": "filing-document-location",
        "statementLabel": "statement-label",
        "presentationRole": "statement-role-or-reference",
        "factLocator": "filing-document-fact-location"
      }
    }
  ]
}
```

For an instant context, `period` uses `{"kind":"INSTANT","instantDate":"YYYY-MM-DD"}`. `xbrlContextCandidates` contains every filing context that matches the fact's concept, period, unit and transformed exact value; it contains one element for a unique match, multiple elements for unresolved candidates, and an empty array when no candidate is found. Preserve each candidate's contextRef, entity identifier, context period, actual axes/members, inline fact transformation attributes and statement/presentation locations. Preserve explicit dimensions as axis/member pairs and typed dimensions with their raw typed-member content; do not reduce either to guessed canonical values in the source envelope. Preserve `contextRef` as a context identifier, never as an axis/member or canonical dimension. An empty `dimensions` array means the context has no explicit dimensions; it does not prove consolidated scope. The envelope stores source facts and locations, not the resolver's scope conclusion; keep that conclusion and reason in versioned normalized revision metadata. `sourceUrl` may continue to identify the Company Facts request; `filingDocument.url` records the filing used for matching. The current importer does not populate this envelope.

The future normalizer must read only the reviewed dimensions from `xbrlContextCandidates` for dimension mapping. The endpoint claim and all filing-context candidates/evidence are immutable source provenance; do not put a canonical scope classification, assessment reason or assessment policy version in this envelope. `FinancialObservationVersion.contentFingerprint` already includes `sourceDimensionsJson`, and persistence creates a new content version rather than overwriting an existing fingerprint. Thus an enriched or corrected source-context envelope is retained as a distinct source version. The existing JSON field is sufficient for the source evidence, so no additive source-evidence schema proposal is needed.

#### Canonical scope assessment and reassessment

Canonical scope is an SPDE interpretation, not provider evidence. Store the canonical value in the normalized metric identity's `dimensionsKey` using only `consolidated`, `segment` or `unknown`. Store its assessment basis, assessment reason, assessment-policy version, mapping-registry version and evidence references in a namespaced `normalization.scopeAssessment` object inside that immutable revision's `derivationParameters` JSON. Keep any existing formula or source-transformation parameters in their own sibling fields; scope metadata must not change `valueOrigin`, `derivationMethod` or capex-transform semantics. For example:

```json
{
  "normalization": {
    "scopeAssessment": {
      "assessedScope": "consolidated",
      "basis": "FILING_CONTEXT_MATCH",
      "assessmentReason": "CONSOLIDATED_CONTEXT_VERIFIED",
      "assessmentPolicyVersion": "sec-scope-policy-v1",
      "mappingRegistryVersion": "registry-version-or-hash",
      "evidenceRefs": [
        {
          "observationVersionId": "observation-version-id",
          "contentFingerprint": "source-evidence-fingerprint",
          "accessionNumber": "accession-number",
          "contextRef": "context-id"
        }
      ]
    }
  }
}
```

For endpoint-only evidence, `assessedScope` is `unknown`, `basis` is `SEC_ENDPOINT_ENTITY_WIDE_ONLY`, and the reason records that filing context is unavailable. For a positively identified parent-only fact, keep the canonical `assessedScope` as `unknown` (there is no approved `parent_only` scope value) and set `assessmentReason` to `PARENT_ONLY_SCOPE_UNSUPPORTED`; this is distinct from missing or ambiguous context and never permits consolidated classification. Missing, unavailable and ambiguous context use distinct reasons such as `FILING_CONTEXT_NOT_FOUND`, `FILING_CONTEXT_UNAVAILABLE` and `FILING_CONTEXT_AMBIGUOUS`. A positively identified segment fact may use `assessedScope=segment`, but remains outside Phase 1 normalization. `evidenceRefs` refer to immutable observation versions whose source-context envelope contains all candidate contexts and their evidence; the revision also retains the existing `FinancialMetricSource` relation to those versions. Keep `valueOrigin=REPORTED` and `derivationMethod` null for a reported value assessed as consolidated; scope assessment does not derive or transform its numeric value. Do not use the normalized metric's mutable `selectionPolicyVersion` for scope policy versioning.

The revision's `assessedScope` must agree with the `scope` value in its normalized metric `dimensionsKey`. `basis` identifies the evidence source; `assessmentReason` records the conclusion/limitation, distinguishing positive parent-only identification from unknown context. Facts left raw because no canonical metric mapping exists retain source evidence and a diagnostic, but do not receive a fabricated canonical scope assessment. Require at least one real accession-backed regression fixture with two or more filing contexts for the same concept and period, including candidates with the same unit and exact transformed numeric value; tests must prove that context/statement evidence, not numeric equality alone, controls attribution.

The current `sourceFingerprint` hashes `derivationMethod`, `algorithmVersion`, and the ordered source observation-version IDs/content fingerprints and operand roles/orders. It is therefore a deterministic fingerprint of normalization inputs, not solely a hash of provider evidence. Preserve and make this meaning explicit: for scope-aware candidates, include the canonicalized assessment result, assessment-policy and mapping-registry versions, evidence references/fingerprints, and other immutable inputs that affect normalization. Exclude job/run and retrieval timestamps, current selection state, and mutable execution state. Serialize assessment parameters canonically and order evidence references deterministically.

`revisionKey` identifies a normalized revision candidate, not the normalized metric identity. It currently hashes issuer, metric definition, `dimensionsKey`, period key, canonical value, origin, derivation method, algorithm version and `sourceFingerprint`; the schema enforces uniqueness for both `revisionKey` and the metric identity `(financialPeriodId, metricDefinitionId, dimensionsKey)`. The persistence service reuses a revision found by `revisionKey` and appends a revision number only for a new key. Thus identical source evidence and assessment inputs must produce the same key and reuse the revision; a changed assessment, policy version, mapping-registry version, evidence reference or other material input must produce a new immutable revision. A changed canonical scope must use its corresponding different `dimensionsKey`, preserving the prior identity and revisions.

The current `createCandidate` does not include scope metadata and does not hash `derivationParameters`, so the existing code does not yet distinguish changes to those assessment inputs. The existing fingerprint/key fields and uniqueness constraints can enforce the rule once future code includes the complete, deterministic inputs described above; do not create a revision solely because an import or normalization job ran again. Never update an existing `FinancialObservationVersion` or prior normalized revision to reflect a later scope interpretation.

The current debt mappings comprise:

| SEC concept | Classification from the configured concept | Phase 1 treatment |
|---|---|---|
| `ShortTermBorrowings` | Borrowing | Candidate for standard `debt` only after accounting-definition, scope and actual-filing validation. |
| `LongTermDebtCurrent` | Borrowing/current portion | Candidate only after validation; do not add it again if an inclusive total already contains current maturities. |
| `LongTermDebtNoncurrent` | Borrowing/noncurrent portion | Candidate only after validation. |
| `LongTermDebtAndFinanceLeaseObligationsCurrent` | Mixed borrowing and finance-lease obligation | Exclude from standard debt unless filing evidence permits a reliable borrowing-only split. |
| `LongTermDebtAndFinanceLeaseObligationsNoncurrent` | Mixed borrowing and finance-lease obligation | Exclude from standard debt unless filing evidence permits a reliable borrowing-only split. |
| `LongTermDebtAndCapitalLeaseObligationsCurrent` | Mixed borrowing and capital-lease obligation | Exclude from standard debt unless filing evidence permits a reliable borrowing-only split. |
| `LongTermDebtAndCapitalLeaseObligationsNoncurrent` | Mixed borrowing and capital-lease obligation | Exclude from standard debt unless filing evidence permits a reliable borrowing-only split. |

These are classifications of the existing configured concepts, not approvals of their use for any issuer. `totalDebt` has no SEC concept tags, no pure lease-liability concept is currently mapped, and no IFRS debt concepts are configured. Do not infer that a mixed concept is a pure lease or pure borrowing; do not add replacement mappings without actual filing evidence.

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
- The agreed scope vocabulary is `scope=consolidated`, `scope=segment` or `scope=unknown`. Unknown scope is an explicit state, never an empty (`{}`) dimensions object and never a synonym for consolidated. Preserve original provider dimensions and do not guess canonical dimensions. If source evidence cannot establish scope, retain the raw fact and diagnose it; use `scope=unknown` only where an explicitly unknown-scope normalized identity is supported and useful.
- Use `{}` only for a metric to which dimensions genuinely do not apply. It must never represent unknown scope, attribution, share basis, cash restriction status or debt maturity.
- Where attribution applies, encode an explicit reviewed value such as `attribution=parent` or `attribution=consolidated`; the complete attribution vocabulary remains to be approved.
- Preserve `basis=basic|diluted` and `cash_restriction=restricted|unrestricted` explicitly where applicable. Unknown cash restriction is not eligible as unrestricted cash; whether to encode that state as a canonical dimension or diagnostic remains a proposed default requiring approval. Other dimensions may include `maturity`, `share_class`, `class=common|preferred`, and `comparison=year_over_year|quarter_over_quarter`, but their allowed values require source review. A `segment` identifier accompanies `scope=segment`; stable identifiers require review before segment normalization.
- Provider context remains in `sourceDimensionsJson`; canonical `dimensionsKey` records only the reviewed SPDE interpretation. Incompatible values never combine.
- Growth metrics use the current period as the normalized period identity and include comparison basis in `dimensionsKey`. Derivation metadata must identify the exact comparison-period key(s); annual year-over-year, quarterly year-over-year and quarterly quarter-over-quarter are not interchangeable.
- A point-in-time leverage ratio using trailing-twelve-month EBITDA is an `INSTANT` ratio at the balance-sheet date with an explicit `basis=ttm` dimension and complete provenance to every quarterly or annual operand period.

### 3.3 Origin, signs and calculation policy

The normalized revision's existing `valueOrigin` remains authoritative for whether an output is reported or derived. Preserve raw provider values and signs unchanged. A sign transformation is allowed only when it is explicit in the versioned mapping/formula configuration, records the transformation and version, and retains links to untouched source observations. In particular, standard FCF is `operatingCashFlow - capexSpendMagnitude`; capex must be normalized to a positive spending magnitude through an explicit, reviewed transformation. Never use an implicit absolute value or overwrite the original observation. A reported value must never be replaced in raw storage by a derived value. If reported and derived candidates coexist, retain both immutable revisions and apply only the subsequently approved selection policy; expose the selected origin.

The current defaults preserve reported signs and the normalizer does not apply the stored `signConvention`. Therefore formulas that need positive expense/outflow magnitudes must use only inputs whose sign treatment is explicitly configured and tested; no implicit absolute-value or sign-flip behavior is permitted.

When D&A is used as an EBITDA operand, it must be validated as a positive add-back magnitude relative to Operating Income. Any transformation from a negative reported expense to a positive add-back must be mapping- or formula-specific, explicit, versioned, and auditable. A cash-flow-statement D&A add-back is not automatically suitable as an EBITDA operand.

### 3.4 Single authoritative mapping registry

The proposed registry is version-controlled application configuration and the sole authority for provider-concept mappings. The database catalog/mapping tables are the deployed runtime representation of an approved registry version, not a second authoring authority. The registry includes provider, taxonomy/namespace and version where known, exact source concept and unit, canonical metric key, canonical dimensions, approved dimension transform, any explicit sign/unit transform, priority, review status and registry version/hash. Unreviewed concepts remain unmapped.

| Component | Responsibility | Must not do |
|---|---|---|
| Canonical metric catalog | Define provider-independent keys, meaning, value kind/unit contract, period kind, allowed/required dimensions, sign semantics, essentiality/history targets, and formula identifiers/versions/source requirements. It is authoritative in version-controlled application configuration. | Encode SEC tags, provider quirks, or silently change an approved definition. |
| Provider mapping registry | Map an exact provider concept and source unit into one catalog key and canonical dimension set; declare reviewed transforms, priority, effective version and evidence. It is authoritative in version-controlled application configuration; the database persists the deployed snapshot. | Infer equivalence from similar labels or permit adapters to keep duplicate tag-to-key mappings. |
| Provider adapters | Acquire/parse provider payloads and preserve raw values, units, currency, dates, native dimensions, filing/accession metadata, source URLs and content fingerprints. Emit provider-native facts for registry lookup. | Calculate ratios/scores, alter source values, discard unknown dimensions, or decide canonical metric identity independently. |
| Normalization service | Resolve provider-native facts through the approved registry; validate period kind, dimensions, units, currency, scope and attribution; create reported revisions; perform supported same-metric period normalization (such as approved cumulative-to-standalone quarter derivation) with complete source links. | Apply unregistered mappings/transforms or calculate cross-metric financial ratios. |
| Derived metric calculation service | Apply only catalog formulas/versioned algorithms to compatible normalized operands using exact decimal arithmetic; create separate immutable derived revisions and provenance to every operand period/source; apply explicit selection policy without overwriting reported history. | Treat absent operands as zero, merge incompatible dimensions, silently replace reported values, or calculate scores/valuation decisions. |

Implementation must replace the current duplicated SEC extraction/tag lists with this registry-driven boundary in a separately reviewed refactor. Runtime persistence must be controlled and versioned: missing approved defaults may be deployed, but manual configuration or disabled mappings must not be silently reset.

## 4. Proposed canonical statement metric catalog

Coverage codes are defined in section 7. A code describes expected SEC Company Facts suitability, not guaranteed issuer availability. `R` means reported, `D` means derived, and `R/D` means either origin is allowed only under the stated definition and must remain distinguishable.

The table includes proposed catalog entries for future consideration. A row explicitly marked as a future candidate is not an active production metric requirement and does not establish approved history, priority or implementation.

| Stable key | Display name and definition | Value kind / semantic unit | Period; applicable dimensions | Origin; annual / quarterly history; priority | SEC expectation |
|---|---|---|---|---|---|
| `revenue` | **Approved semantic definition:** The issuer's reported consolidated top-line revenue for the reporting period, as defined by its applicable accounting framework and business model, excluding amounts separately presented that are not classified as revenue. Preserve net sales and total revenues as distinct concepts where reported. This does not exclude ordinary bank or insurer revenue. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R; yes / yes; Essential | G |
| `costOfRevenue` | **Approved semantic definition:** Complete direct costs associated with recognized revenue in the issuer's evidenced consolidated accounting presentation. Function-based and nature-based presentations are distinguished. Nature-of-expense categories must not be independently allocated without complete issuer evidence or a separately approved reconciliation. A complete issuer-disclosed subtotal may qualify outside primary statements if meaning, scope, period, currency/unit and provenance are established. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope`, presentation basis | R; yes / yes; Recommended | S |
| `grossProfit` | **Approved semantic definition:** Consolidated gross-profit amount representing revenue less direct costs of revenue in the issuer's applicable accounting presentation, before broader operating expenses. It may use an eligible reported subtotal or separately approved compatible revenue/cost operands. Negative gross profit is valid; gross profit is unavailable when no defensible comparable concept exists. A reported subtotal may qualify outside primary statements based on verified meaning, scope, period and provenance. Cost of Revenue approval is not required for such independently verified reported evidence, but is required before derivation. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope` | R/D; yes / yes; Recommended | S |
| `sellingGeneralAdministrative` | Complete issuer-reported SG&A expense subtotal. Exclude Cost of Revenue and other operating expenses unless explicitly included in the issuer-defined subtotal. Prefer the complete reported subtotal; do not add overlapping components, infer a residual, reconstruct, or substitute broader Operating Expenses. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R; yes / yes; Optional | S |
| `researchAndDevelopment` | Research and development expense, not capitalized development assets. Retain the source's expense-versus-capitalized distinction. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R; yes / yes; Recommended | S |
| `operatingExpenses` | **Approved semantic definition:** Complete reported consolidated operating-expense subtotal for the reporting period, outside direct Cost of Revenue and under the issuer's compatible accounting presentation. A label is insufficient; eligibility requires complete meaning and relationship to Cost of Revenue. Component aggregation, nature-of-expense allocation and Gross Profit-minus-Operating-Income reconstruction are not approved. Adjusted or management-defined substitutes are excluded. Unusual charges remain included when included in the complete reported subtotal. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope`, source presentation metadata | R; yes / yes; Recommended | U |
| `operatingIncome` | **Operating Income (`operatingIncome`)** represents the issuer's consolidated operating profit or loss for a reporting period, according to its applicable accounting framework and evidenced business-model presentation. It may be accepted from an eligible reported subtotal when filing evidence establishes its economic meaning, scope, period, currency, unit, accounting framework and provenance. It may be derived as Gross Profit minus Operating Expenses only when both operands are complete and compatible and the issuer's presentation establishes that this calculation fully represents the operating result. Other intervening operating income or expense items must not be ignored. Reported and derived revisions remain distinct and immutable. Neither automatically supersedes the other. For conventional non-financial businesses, financing interest is generally outside Operating Income, and issuer-specific filing evidence must establish the treatment. For financial institutions, interest may be part of ordinary operations, and issuer-specific evidence is required. Initial scope is consolidated only; segment-level Operating Income is deferred. Complete consolidated presentations may retain or exclude discontinued-operation amounts when equivalent scope is established; parent-only facts never qualify as consolidated. TTM Operating Income remains a DURATION amount; no instant version of Operating Income is introduced. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope` | R/D; yes / yes; Essential | S |
| `depreciationAndAmortization` | Depreciation and amortization expense/add-back for the period. Do not assume cash-flow add-back, income-statement expense and segment disclosures are interchangeable without context. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, optionally `segment` | R; yes / yes; Recommended | S |
| `ebitda` | SPDE-defined EBITDA. Proposed calculation is operating income plus depreciation/amortization where both inputs are compatible in periods, scope, dimensions, definitions, currency and source coverage. D&A must represent depreciation and amortization actually included in, or explicitly reconciled to, the Operating Income presentation; matching period, scope, and dimensions alone is insufficient. D&A must be validated as a positive add-back magnitude relative to Operating Income. Raw source values and signs are preserved; any transformation from a negative reported expense to a positive add-back must be explicitly validated, mapping- or formula-specific, versioned, and auditable. Operating Income and Depreciation and Amortization must use compatible accounting-framework definitions. US-GAAP and IFRS operands must not be combined merely because their labels appear equivalent; demonstrable semantic comparability is required. Accept a reported EBITDA only after its definition reconciles to this basis; if a reported candidate cannot be reconciled, it remains unresolved and must not qualify as canonical reported EBITDA. Initial scope is consolidated only; segment-level EBITDA is deferred. Complete consolidated presentations may retain or exclude discontinued-operation amounts when equivalent scope is established across Operating Income, D&A, and reported EBITDA; continuing-only or discontinued-only observations do not substitute for complete consolidated scope; parent-only facts never qualify as consolidated. TTM EBITDA remains a DURATION amount covering the trailing twelve-month reporting window; no instant version of EBITDA is introduced. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope` | R/D; yes / yes; Recommended | C |
| `adjustedEbitda` | Management-defined adjusted EBITDA with its reconciliation/adjustments retained; not interchangeable with SPDE EBITDA or another issuer's adjusted EBITDA. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, canonical `adjustment_basis` only if definitions can be normalized | R only; yes / yes; Optional | N |
| `interestExpense` | Interest/finance expense recognized during the period; document whether leases and capitalized interest are included. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, `financing_type` if material | R; yes / yes; Recommended | S |
| `pretaxIncome` | **Approved semantic definition:** `pretaxIncome` is the issuer-reported profit or loss before income taxes for a reporting period under its applicable accounting framework and complete consolidated financial reporting presentation. The complete consolidated result includes continuing and discontinued operations when both are included in that result. A complete consolidated subtotal is required; parent-only and segment-only amounts are ineligible. Continuing-only and discontinued-only amounts are not interchangeable with the complete metric, and separate components may be combined only when issuer evidence establishes compatible scope, period, accounting basis, composition and their relationship to the complete consolidated result. NCI is not an adjustment. A note-disclosed amount qualifies only when evidence establishes the same pretax economic measure, period, complete consolidated scope and accounting presentation; a similar label or matching number alone is insufficient. Reported-only: no estimation, reconstruction, allocation or derivation from other metrics. Preserve annual, issuer-reported standalone-quarter and YTD observations as reported; YTD is not a standalone quarter. Standalone-quarter derivation and TTM are deferred and require separate approval. Distinct from Operating Income; no bridge through Interest Expense. Preserve reported sign, precision, currency, units and scaling; no blanket absolute value, implicit scaling, sign conversion or FX conversion. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope`, attribution if available | R; yes / yes; Recommended | S |
| `incomeTaxExpense` | **Approved semantic definition:** `incomeTaxExpense` represents income tax expense or income tax benefit recognized in profit or loss by the issuer for the reporting period, under its applicable accounting framework and complete consolidated financial reporting presentation. Include current and deferred tax components only when recognized in profit or loss and included in the issuer's reported tax expense/benefit. Only taxes classified as income taxes under the applicable framework qualify; payroll, property, sales, excise, production-based and other non-income taxes are excluded unless specifically classified as income taxes. A complete consolidated reported P&L tax amount is required; qualifying note disclosure may establish it. Continuing-only observations remain separately identified and do not populate the complete consolidated metric by default; parent-only and segment-only facts are ineligible. Include discontinued-operation tax only when it forms part of the complete reported consolidated P&L tax result; do not infer it from after-tax income/loss or combine incompatible continuing/discontinued amounts. OCI and direct-equity tax are excluded. Preserve unusual and discrete tax items included in reported P&L tax expense/benefit; do not normalize them. Reported-only: no estimation or derivation from pretax income, effective/statutory tax rates, cash taxes, taxes payable, deferred-tax balances/movements, or the difference between pretax and net income. Prefer a reported total over components; aggregate current/deferred components only when complete, mutually exclusive, compatible and reconciled to the same total, without double counting. Verify accounting meaning, scope, recognition location, period boundaries, currency, unit, scaling, sign and provenance from filing evidence. Preserve raw values/signs and decimal precision; no implicit FX, blanket absolute-value, sign inference from typography, or expense/benefit conversion. Effective tax rate is a separate deferred ratio. Source concepts remain candidates; no mappings are approved. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope`; P&L recognition; continuing/discontinued presentation where applicable | R; yes / yes; Recommended | S |
| `netIncome` | **Approved semantic definition:** Consolidated net income/loss including noncontrolling interests. Source eligibility requires taxonomy and filing evidence; it must not be inferred solely from `NetIncomeLoss`, `ProfitLoss` or another tag name. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope`, with attribution evidence distinguishing it from parent-only income | R; yes / yes; Essential | G |
| `netIncomeAttributableToParent` (future candidate) | **Approved semantic distinction:** Net income/loss attributable to the parent. This is separate from `netIncome` and requires its own source-mapping evidence. It is not an active production catalog key: adding it requires later catalog approval and a reviewed source mapping. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope`, parent attribution | Deferred; no active history requirement; no approved priority | G |
| `eps` | Earnings/loss per share with independent basic and diluted facts. Use `basis=basic` or `basis=diluted`; preserve scope, attribution and share class where applicable. | CURRENCY_PER_SHARE / currency_per_share | DURATION; `basis`, `scope`, `attribution`, share class | R; yes / yes; Essential | S |
| `weightedAverageShares` | Reported period-weighted EPS denominator. Keep basic and diluted bases distinct and compatible with the corresponding EPS numerator's reporting entity, scope, attribution and share class. No period-end share substitution or reconstructed dilution; preserve actual periods and YTD identity. | SHARE_COUNT / shares | DURATION; `basis`, `scope`, `attribution`, share class | R; yes / yes; Recommended | S |
| `operatingCashFlow` | **Approved semantic definition:** Net cash provided by or used in operating activities for the reporting period, on the issuer's complete consolidated basis. Includes discontinued-operation amounts when they are included in the complete reported total; continuing/discontinued-only components remain separate and are not substitutes. Preserve the reported sign and applicable currency/unit exactly. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope`; actual filing period boundaries | R; yes / yes; Essential | G |
| `capitalExpenditure` | **Approved semantic definition:** Gross consolidated cash expenditure for property, plant and equipment during the reporting period. It is not investing cash flow, a PP&E balance change, a business acquisition, intangible investment or net fixed-asset investment. Include only identifiable PP&E cash purchases; exclude bundled asset acquisition portions not reliably established, business combinations, intangibles, goodwill, noncash additions and lease additions. Preserve the raw sign and source origin; an explicitly reviewed sign normalization may produce a positive spending magnitude while retaining `valueOrigin=REPORTED`. | CURRENCY_AMOUNT / currency_amount | DURATION; consolidated `scope`; actual filing period boundaries | R; yes / yes; Essential | S |
| `investingCashFlow` | Complete reported net cash provided by/used in investing activities under the applicable accounting framework. Preserve consolidated versus issuer-only scope and framework classification; no reconstruction from components and no substitution of CapEx or other cash-flow measures. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope` | R; yes / yes; Optional | G |
| `financingCashFlow` | Complete reported net cash provided by/used in financing activities under the applicable accounting framework. Preserve consolidated versus issuer-only scope and framework classification; no reconstruction from borrowing, repayment, dividend, repurchase or other components. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope` | R; yes / yes; Optional | G |
| `dividendsPaid` | Cash dividends paid during the period. Use `class=common`/`preferred` when known; do not add overlapping generic and class-specific observations. | CURRENCY_AMOUNT / currency_amount | DURATION; `class`, `scope` | R; yes / yes; Recommended | S |
| `dividendsPerShare` | Issuer-reported dividend amount per share with share class and declaration/payment basis explicit. Preserve denomination currency and exact share/instrument basis; issuer-share amounts are not presumed equivalent to ADR, depositary-receipt, CDR or other traded-instrument amounts. Do not infer missing currency, instrument basis, class or timing identity. | CURRENCY_PER_SHARE / currency_per_share | DURATION; `class`, basis/frequency if needed | R; yes / yes; Optional | S |
| `shareRepurchases` | Cash spent repurchasing shares during the period; does not by itself establish net share-count reduction. | CURRENCY_AMOUNT / currency_amount | DURATION; share class, `scope` | R; yes / yes; Recommended | S |
| `stockBasedCompensation` | Recognized share-based compensation expense for the period. Do not equate it with every noncash cash-flow adjustment without verifying the source definition. | CURRENCY_AMOUNT / currency_amount | DURATION; `scope`, award type if available | R; yes / yes; Recommended | U |
| `cashAndEquivalents` | Cash and cash equivalents at a measurement date; explicitly distinguish `cash_restriction=unrestricted` from `restricted`. If the source does not establish restriction status where it matters, do not treat it as unrestricted cash. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, `cash_restriction` | R; no / no; Essential | G |
| `shortTermInvestments` | Short-term/current investments at a measurement date. Do not automatically treat all investments as cash equivalents for liquidity or net-debt formulas. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, investment type | R; no / no; Recommended | S |
| `accountsReceivable` | Trade/accounts receivable at a measurement date, net/gross basis and current/noncurrent scope identified where available. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, classification | R; no / no; Recommended | S |
| `inventory` | Inventory at a measurement date; retain source measurement basis and industry-specific valuation context. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, inventory class if available | R; no / no; Recommended | S |
| `operatingCurrentAssets` | Explicitly classified operating current assets; exclude cash, cash equivalents and short-term investments. Do not treat the whole current-assets total as operating assets. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, `attribution` | R/D; no / no; Optional | U |
| `operatingCurrentLiabilities` | Explicitly classified operating current liabilities; exclude borrowings and lease liabilities. Do not treat total current liabilities as operating liabilities. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, `attribution` | R/D; no / no; Optional | U |
| `currentAssets` | Total current assets at a measurement date; do not reconstruct from only the components that happen to be available. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Essential | G |
| `currentLiabilities` | Total current liabilities at a measurement date; retain current maturity classification and scope. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Essential | G |
| `totalAssets` | Total assets at a measurement date. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Recommended | G |
| `totalLiabilities` | Total liabilities at a measurement date; do not treat as debt. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Recommended | G |
| `debt` | Interest-bearing borrowings at a measurement date, excluding lease liabilities from standard SPDE debt; retain maturity components without aggregation at acquisition. | CURRENCY_AMOUNT / currency_amount | INSTANT; `maturity`, `scope`, `attribution` where applicable | R; no / no; Essential | S |
| `leaseLiabilities` | Lease liabilities at a measurement date, separate from borrowings and from standard SPDE debt. | CURRENCY_AMOUNT / currency_amount | INSTANT; `maturity`, `scope`, `attribution` | R; no / no; Recommended | S |
| `totalDebt` | Standard SPDE total debt: non-overlapping borrowing components only; excludes all lease liabilities. A reported total is eligible only if it reconciles to this definition. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, `attribution` where applicable | R/D; no / no; Essential | C |
| `leaseInclusiveTotalDebt` | Optional total debt including separately reported lease liabilities; never substitute for standard `totalDebt`. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, `attribution` where applicable | D; no / no; Optional | C |
| `totalEquity` | Equity at a measurement date; distinguish parent-attributable equity from total equity including non-controlling interests. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, `attribution` | R; no / no; Recommended | G |
| `goodwill` | Issuer-reported goodwill carrying amount at the actual reporting date, with consolidated scope distinct from parent-only or segment amounts. Keep separate from identifiable intangibles; no inference from acquisition consideration or purchase-price allocation gaps. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope` | R; no / no; Optional | S |
| `intangibleAssets` | Complete issuer-reported identifiable-intangible carrying amount at the actual reporting date, distinct from goodwill. Partial classes are not a complete aggregate unless issuer evidence establishes completeness; no overlapping aggregation or reconstruction. | CURRENCY_AMOUNT / currency_amount | INSTANT; `scope`, identifiable/unidentifiable basis | R; no / no; Optional | S |
| `sharesOutstanding` | Issued/common shares outstanding at a measurement date; retain share class and do not confuse issuer shares with listed instrument/CDR units. | SHARE_COUNT / shares | INSTANT; share class | R; no / no; Essential | S |

`freeCashFlow` is intentionally placed among calculated metrics below rather than treated as a directly reported statement line.

## 5. Derived metrics, formulas and source requirements

All formulas require compatible issuer, currency, dimensions, accounting scope and period alignment. Exact decimal arithmetic is required. A missing operand, zero denominator, incompatible dimension, unsupported sign convention or incomplete period makes the result unavailable with a diagnostic; it must not be filled with zero or a proxy. Every derived revision must link to every operand revision/source observation.

For percentage and ratio outputs, store dimensionless fractions and apply percent formatting only at presentation. Formula outputs remain `valueOrigin=DERIVED`, with a versioned derivation method. If a provider reports the same measure, retain it as `REPORTED` and do not silently substitute one origin for another.

Every row below describes a derived candidate (`D`). `grossProfit`, `operatingIncome`, `ebitda`, `freeCashFlow` and `totalDebt` may also have a reported candidate (`R`) only when it reconciles to the approved definition; the origin remains explicit on each revision.

| Stable key | Display name and definition | Value kind / period / dimensions | Formula and required source metrics | History / priority | SEC availability |
|---|---|---|---|---|---|
| `revenueGrowth` | **Approved semantic definition:** SPDE-derived, dimensionless growth from current consolidated revenue and comparable prior consolidated revenue: `(current revenue / prior revenue) - 1`. Distinguish `as-reported-period growth` from `period-adjusted comparable growth`. Annual YoY is primary, quarterly YoY is secondary, and quarterly QoQ is supplementary. Preserve exact periods and operand revisions. | RATIO / DURATION; `comparison=year_over_year|quarter_over_quarter`, `growth_interpretation=as-reported-period|period-adjusted-comparable`, `scope=consolidated` | `(current revenue / prior revenue) - 1`; prior/base zero or negative means unavailable; negative current revenue is valid for a positive base with `NEGATIVE_CURRENT_REVENUE`. Source mappings and implementation remain unapproved. | Annual and quarterly; Essential | C |
| `netIncomeGrowth` | **Approved semantic definition:** SPDE-derived, dimensionless growth from current consolidated net income including noncontrolling interests and prior comparable consolidated net income: `(current netIncome / prior netIncome) - 1`. Preserve positive, zero and negative transition rules; maintain complete consolidated scope across discontinued-operation presentation changes. | RATIO / DURATION; `comparison=year_over_year|quarter_over_quarter`, `growth_interpretation=as-reported-period|period-adjusted-comparable`, `scope=consolidated`, `attribution=consolidated` | A zero or negative prior net-income base makes percentage growth unavailable. When the prior base is positive, a zero current value produces exactly `-100%`, while a negative current value produces the mathematical result and flags `PROFIT_TO_LOSS_TRANSITION`. Source mappings and implementation remain unapproved. | Annual and quarterly; Recommended | C |
| `dilutedEpsGrowth` | Growth in diluted EPS across comparable periods. | RATIO / DURATION; `basis=diluted`, comparison | `(current diluted EPS / prior comparable diluted EPS) - 1`; do not calculate across zero or sign-changing bases as an ordinary growth rate. | Annual and quarterly; Recommended | C |
| `grossProfit` | Gross profit when no compatible reported subtotal exists and complete components are available. | CURRENCY_AMOUNT / DURATION; scope/segment | `revenue - costOfRevenue`; same period, currency, scope and classification. | Annual and quarterly; Recommended | C |
| `grossMargin` | Gross profit as a proportion of revenue. | RATIO / DURATION; scope/segment must match | `grossProfit / revenue`; requires reported or approved compatible gross profit and nonzero revenue. | Annual and quarterly; Recommended | C |
| `grossProfitGrowth` | **Approved Supporting metric:** Percentage change in eligible canonical consolidated Gross Profit. Prior Gross Profit must be strictly positive; current may be positive, zero or negative. Zero current is −100%; negative current preserves the mathematical result and transition classification. | RATIO / DURATION; consolidated scope; annual YoY and corresponding standalone-quarter YoY | `((current Gross Profit / prior Gross Profit) − 1) × 100`; prior zero/negative unavailable; no absolute-value denominator, QoQ, TTM, CAGR or forecast. | Annual and quarterly; approved | C |
| `operatingIncome` | Operating income when no compatible reported subtotal exists and complete components are available. | CURRENCY_AMOUNT / DURATION; scope/segment | `grossProfit - operatingExpenses`; only if the expense subtotal is complete and defined on the same basis. | Annual and quarterly; Essential | C |
| `operatingMargin` | Operating income as a proportion of revenue. | RATIO / DURATION; scope/segment must match | `operatingIncome / revenue`; requires matching operating-profit and revenue definitions. | Annual and quarterly; Essential | C |
| `operatingIncomeGrowth` | **Approved Supporting metric:** Percentage change in eligible approved consolidated Operating Income, preserving its reported/derived identity and intervening operating-item treatment. Prior must be strictly positive; current may be positive, zero or negative. | RATIO / DURATION; consolidated scope; annual YoY and corresponding standalone-quarter YoY | `((current Operating Income / prior Operating Income) − 1) × 100`; prior zero/negative unavailable; no absolute-value denominator, QoQ, TTM, CAGR or forecast. | Annual and quarterly; approved | C |
| `netMargin` | Net income as a proportion of revenue. | RATIO / DURATION; scope/attribution must match | `netIncome / revenue`; parent-attributable net income must not be mixed with a differently scoped revenue without an approved rule. | Annual and quarterly; Recommended | C |
| `ebitda` | SPDE EBITDA when no compatible reported value exists. | CURRENCY_AMOUNT / DURATION; scope/segment | `operatingIncome + depreciationAndAmortization`; only after resolving what D&A and operating income include. | Annual and quarterly; Recommended | C |
| `ebitdaGrowth` | **Approved Supporting metric:** Percentage change in eligible issuer-reported, evidenced canonical EBITDA. Do not reconstruct EBITDA or substitute adjusted EBITDA, EBITDAR or segment EBITDA. Prior must be strictly positive; current may be positive, zero or negative. | RATIO / DURATION; consolidated scope; annual YoY and corresponding standalone-quarter YoY | `((current reported EBITDA / prior reported EBITDA) − 1) × 100`; prior zero/negative unavailable; no TTM construction, YTD-to-quarter derivation, QoQ, CAGR or forecast. | Annual and quarterly; approved | C |
| `freeCashFlow` | Cash generated after PP&E capital expenditure under the standard SPDE definition. | CURRENCY_AMOUNT / DURATION; scope | `operatingCashFlow - capexSpendMagnitude`; capex is a positive spend amount produced only by an explicit, reviewed transformation. Preserve the original capex value/sign. A reported company-defined FCF is a separate reported-origin candidate and is equivalent only after reconciliation to this formula. | Annual and quarterly; Essential | C |
| `freeCashFlowMargin` | Free cash flow as a proportion of revenue. | RATIO / DURATION; scope must match | `freeCashFlow / revenue`; requires nonzero revenue and compatible period/scope. | Annual and quarterly; Recommended | C |
| `freeCashFlowGrowth` | **Approved Core metric:** Percentage change in canonical SPDE Free Cash Flow: `((current FCF − prior FCF) / abs(prior FCF)) × 100`. Prior FCF must be nonzero; negative prior FCF is eligible using its absolute magnitude. Preserve explicit positive/zero/negative transition classes and inherit all approved FCF operand restrictions. | RATIO / DURATION; consolidated scope; annual YoY and corresponding standalone-quarter YoY | `((current FCF − prior FCF) / abs(prior FCF)) × 100`; no zero prior, QoQ, TTM, forecasts or unsupported standalone-quarter CapEx derivation. | Annual and quarterly; approved | C |
| `workingCapital` | Broad balance-sheet working capital; not operating net working capital. | CURRENCY_AMOUNT / INSTANT; `scope`, attribution | `currentAssets - currentLiabilities`; same date/currency/scope. | At annual and quarterly balance dates; Recommended | C |
| `operatingNetWorkingCapital` | **Semantically approved:** operating current assets net of operating current liabilities; exclude cash/investments and financing balances under the approved policy. Keep separate from broad working capital. | CURRENCY_AMOUNT / INSTANT; `scope`, attribution | `operatingCurrentAssets - operatingCurrentLiabilities`; requires complete, explicitly classified operands under the approved policy. | At annual and quarterly balance dates; approved semantic definition; see section 16 and decision record section 42 | C |
| `currentRatio` | Current assets relative to current liabilities. | RATIO / INSTANT; scope | `currentAssets / currentLiabilities`; same measurement date, nonzero liabilities. | At annual and quarterly balance dates; Essential | C |
| `quickRatio` | Liquid current assets relative to current liabilities. | RATIO / INSTANT; `scope`, attribution | Proposed strict formula: `(unrestricted cashAndEquivalents + shortTermInvestments + accountsReceivable) / currentLiabilities`; requires confirmed unrestricted cash and compatible, non-overlapping components. | At annual and quarterly balance dates; Recommended | C |
| `cashRatio` | **Approved Supporting metric:** Eligible unrestricted cash and cash equivalents plus eligible short-term investments, relative to complete reported current liabilities. Avoid double counting combined cash/cash-equivalent balances; short-term investments require established liquidity, availability and value stability. | RATIO / INSTANT; consolidated scope; same reporting date | `Eligible Cash Resources / Complete Reported Current Liabilities`; liabilities must be complete and strictly positive; potentially material ambiguous cash/investments require withholding. | Annual and quarterly balance dates; approved | C |
| `netDebt` | Standard SPDE debt (borrowings, excluding leases) less confirmed unrestricted cash and cash equivalents. | CURRENCY_AMOUNT / INSTANT; `scope`, attribution | `totalDebt - cashAndEquivalents[cash_restriction=unrestricted]`; do not calculate if cash restriction status or debt definition is unknown. | At annual and quarterly balance dates; Essential | C |
| `leaseInclusiveNetDebt` | Optional lease-inclusive debt less confirmed unrestricted cash; separate from standard net debt. | CURRENCY_AMOUNT / INSTANT; `scope`, attribution | `leaseInclusiveTotalDebt - cashAndEquivalents[cash_restriction=unrestricted]`; same date, currency and scope. | At annual and quarterly balance dates; Optional | C |
| `debtToEquity` | Standard borrowings relative to equity; leases excluded. | RATIO / INSTANT; `scope`, attribution | `totalDebt / totalEquity`; same date and compatible equity/debt scope; unavailable for zero equity. | At annual and quarterly balance dates; Recommended | C |
| `netDebtToEbitda` | Standard net debt relative to trailing-twelve-month standard EBITDA at the balance-sheet date; leases excluded. | RATIO / INSTANT; `basis=ttm`, `scope`, attribution | `netDebt at date / TTM ebitda`; requires compatible four-quarter operands (or approved equivalent) and complete provenance to all component periods. | At annual and quarterly balance dates; Essential | C |
| `totalDebt` | Standard SPDE total debt when no compatible directly reported total exists. | CURRENCY_AMOUNT / INSTANT; `scope`, attribution | Sum non-overlapping borrowing components only; exclude all lease liabilities. Do not double count current maturities in long-term debt. | At annual and quarterly balance dates; Essential | C |
| `leaseInclusiveTotalDebt` | Optional lease-inclusive debt when no directly reported equivalent exists. | CURRENCY_AMOUNT / INSTANT; `scope`, attribution | `totalDebt + leaseLiabilities` for the same date, scope, currency and attribution; preserve the lease-inclusive identity as a separate metric. | At annual and quarterly balance dates; Optional | C |
| `returnOnEquity` | Profit attributable to the relevant owners relative to average matching equity. | RATIO / DURATION; scope/attribution | `period net income attributable to owners / average(start,end) equity attributable to those owners`; requires opening and closing equity and matching attribution. | Annual and quarterly; Recommended | C |
| `returnOnAssets` | Profit from the period relative to average assets. | RATIO / DURATION; consolidated scope | `consolidated period net income / average(start,end) total assets`; require same consolidated scope and opening/closing balances. | Annual and quarterly; Optional | C |
| `assetTurnover` | **Approved Core metric:** Canonical consolidated Revenue divided by average complete reported Total Assets. Opening and closing balances must match the exact Revenue-period boundaries and dates. | RATIO / DURATION; consolidated scope; annual and standalone-quarter periods | `Revenue / ((Opening Total Assets + Closing Total Assets) / 2)`; positive average-assets denominator; assess material acquisitions/disposals and boundary comparability. | Annual and quarterly; approved | C |
| `returnOnInvestedCapital` | **Semantically approved:** Return on Invested Capital (ROIC); its approved formula and operand eligibility are governed by the approved ROIC semantic policy in decision record section 36. | RATIO / DURATION; consolidated scope and approved operand dimensions | `NOPAT / Average Invested Capital × 100`; use only eligible NOPAT and Invested Capital under the approved policy. | Annual and quarterly; semantic methodology approved; implementation remains separately unauthorized | C |
| `returnOnCapitalEmployed` | **Approved Supporting metric:** Eligible issuer-reported EBIT divided by average broad Capital Employed, where Capital Employed is Total Assets less Current Liabilities. It is distinct from ROIC's operating Invested Capital. | RATIO / DURATION; compatible scope; annual and standalone-quarter periods | `Eligible EBIT / ((Opening Capital Employed + Closing Capital Employed) / 2) × 100`; require positive endpoints/average, eligible EBIT and exact boundary compatibility; no reconstructed EBIT. | Annual and quarterly; approved | C |
| `nopatChangeToInvestedCapitalChange` | **Approved Supporting metric:** Annual change in canonical NOPAT divided by change in actual closing Invested Capital between consecutive fiscal-year ends. Descriptive change-based indicator, not realized incremental return or capital deployed. | RATIO / DURATION; consolidated scope; annual-only | `((NOPAT_t − NOPAT_t−1) / (Closing Invested Capital_t − Closing Invested Capital_t−1)) × 100`; zero change unavailable; negative capital change withheld; small positive denominator requires sensitivity assessment. | Annual only; approved | C |
| `reinvestmentRate` | **Approved Supporting metric:** Eligible net operating reinvestment relative to positive annual NOPAT, combining eligible Capital Investment less Capital Consumption plus change in approved Operating NWC. | RATIO / DURATION; consolidated scope; annual-only | `((CapitalInvestmentMagnitude − CapitalConsumptionMagnitude + ClosingOperatingNWC − OpeningOperatingNWC) / NOPAT) × 100`; complete compatible annual flows and exact NWC boundary balances required; zero/negative NOPAT unavailable. | Annual only; approved | C |
| `operatingCashFlowToNetIncome` | Signed canonical consolidated Operating Cash Flow divided by signed canonical consolidated Net Income including NCI, expressed as a percentage. Requires compatible complete consolidated scope, operations, currency, units and exact period. No issuer-level OCF exception, reconstruction or blanket sign conversion. | RATIO / DURATION; consolidated scope and compatible complete operations | Signed canonical OCF / signed canonical Net Income × 100. Annual and standalone-quarter only when both operands independently qualify for the same exact period; no TTM, YTD/standalone mixing or annualization. Zero NI is unavailable; negative NI is withheld for conventional ratio interpretation; negative OCF with positive NI remains a valid negative result. | Annual and standalone quarters; Recommended; Supporting | C |
| `interestCoverage` | Operating Income available to cover eligible gross Interest Expense. The numerator must be evidenced as before and not already include the same gross interest expense used as denominator; no automatic lease-interest inclusion or net-interest substitution. | RATIO / DURATION; compatible consolidated scope and operations | Canonical Operating Income / eligible gross Interest Expense magnitude. Annual and standalone-quarter only with compatible operands; no TTM or YTD/standalone mixing. Zero denominator unavailable; small positive denominator sensitivity disclosed; financial institutions require issuer-specific applicability. | Annual and standalone quarters; Recommended; Supporting | C |
| `dilutedShareCountPremium` | Difference between diluted and basic weighted-average share counts as a proportion of basic weighted-average shares. It is not actual issuance or realized dilution. | RATIO / DURATION; `scope`, attribution, share class | `(diluted weighted-average shares / basic weighted-average shares) - 1`; requires the same period, scope, attribution and class, plus nonzero basic shares. | Annual and quarterly; Optional proposal | C |
| `dilutedShareCountGrowth` | Year-over-year change in diluted weighted-average shares; a proxy trend, not a measure of actual issuance or realized dilution. | RATIO / DURATION; `basis=diluted`, comparison, `scope`, attribution, share class | `(current diluted weighted-average shares / prior-year comparable diluted weighted-average shares) - 1`; adjust for splits/reorganizations or mark incomparable. | Annual and quarterly; Recommended | C |
| `dividendPayoutRatio` | Eligible cash dividends paid relative to positive canonical Net Income including NCI. Requires complete compatible distribution and earnings populations; preserve class identity and raw signs, with only evidence-supported economic-magnitude orientation. | RATIO / DURATION; consolidated scope, dividend class and compatible operations | Eligible Dividends Paid economic magnitude / canonical Net Income × 100. Annual-only. Aggregate only complete, compatible, mutually exclusive non-overlapping dividend observations; no generic-total plus component double count. Zero/negative NI unavailable; above 100% retained. | Annual only; Recommended; Supporting | C |
| `capitalExpenditureToRevenue` | Eligible gross PP&E cash expenditure magnitude relative to canonical Revenue. Excludes acquisitions, intangibles, goodwill, noncash additions, lease additions and disposal proceeds; source sign is preserved and any orientation must already be authorized by the CapEx policy. | RATIO / DURATION; compatible consolidated scope and operations | Eligible canonical Capital Expenditure magnitude / canonical Revenue × 100. Annual and standalone-quarter only where both operands independently qualify for the same exact period; no TTM or unsupported period construction. | Annual and standalone quarters; Optional; Supporting | C |
| `stockBasedCompensationToRevenue` | Complete canonical share-based compensation expense recognized in P&L relative to canonical Revenue. No construction from partial functional/award components and no substitution of cash-flow add-backs. | RATIO / DURATION; compatible consolidated scope and operations | Complete canonical Stock-Based Compensation expense / canonical Revenue × 100. Annual and standalone-quarter only where both operands independently qualify for the same exact period; no TTM, YTD/standalone mixing or component reconstruction. | Annual and standalone quarters; Optional; Supporting | C |
| `investedCapital` | Approved balance measure used as the denominator foundation for ROIC; not a standalone score. | CURRENCY_AMOUNT / INSTANT; consolidated scope | Eligible operating assets less eligible operating liabilities under the approved ROIC policy; apply its complete component, classification and exclusion rules. | At annual and quarterly balance dates; approved as part of the ROIC methodology; implementation remains separately unauthorized | C |

### 5.1 Directly reported versus derived preference

The proposed values should follow these rules:

- Facts such as revenue, cash, total assets, EPS and cash-flow statement lines are reported observations if actually present in source data.
- Derived ratios and growth values are separate metric definitions with explicit periods/dimensions and complete source links.
- `grossProfit`, `operatingIncome`, `totalDebt`, `ebitda`, and `freeCashFlow` may have both a reported candidate and an SPDE-derived candidate only when the reported definition can be reconciled to the canonical definition. They remain distinct revisions with distinct `valueOrigin`. The deterministic current-selection rule when both candidates exist is not yet approved; until then, preserve both and report conflicts rather than silently selecting or replacing one.
- Company-defined adjusted EBITDA is not an alias for SPDE EBITDA. Keep `adjustedEbitda` as a separate optional key and retain management's reconciliation/definition as evidence; do not aggregate it with standard EBITDA.
- SEC facts already mapped to a canonical key do not automatically prove a compatible definition. Source tags, dimensions, currency, units, filing form, attribution and period must pass mapping validation first.

### 5.2 Formula versioning, comparison identity and reproducibility

Metric definitions and formula specifications are authoritative in version-controlled application configuration. Each formula must have a stable identifier and explicit version. A formula change creates a new derived revision; it never edits or deletes prior revisions. A recalculation under a new formula version may become current only through the explicit revision-selection policy.

For reproducibility, each derived revision/run must retain:

- Canonical metric key and definition/catalog version.
- Formula identifier, formula version and calculation implementation version.
- Provider-mapping registry version/hash used to normalize each source fact.
- Exact input normalized metric revision identifiers and `FinancialPeriod.periodKey` values.
- Canonical dimensions, currency/unit, explicit transformations and calculation parameters.
- Exact source-observation version IDs/content fingerprints for every operand, filing accession/date/form, and source URL where available.
- A deterministic source fingerprint over the formula/configuration version and ordered operand revisions.

Use the existing `algorithmVersion`, `derivationParameters`, `sourceFingerprint` and `FinancialMetricSource` records where they provide durable, queryable storage. `FinancialMetricSource` must link to every underlying observation version; `derivationParameters` must identify the exact normalized operand revisions and period keys. Verify during implementation that this is sufficient for audit/reconstruction. If a durable registry version or operand link cannot be represented safely, stop and propose a minimal additive schema design before implementing that part.

For growth, the current observation's annual/quarterly `periodKey` identifies the result period, while `dimensionsKey` includes the comparison basis. The derivation parameters identify the exact comparison-period key(s). Thus annual YoY, quarterly YoY and quarterly QoQ are distinct identities. Changes in fiscal calendars, stubs, restatements or split adjustments must either satisfy explicit comparability rules or produce a diagnostic instead of a result.

For TTM ratios, record each input quarter's immutable revision ID, period key, currency, dimensions and source observation versions. Do not retain only a rolled-up TTM number or link only to the latest quarter. The reported net-debt operand is from the ratio's measurement date; EBITDA operands must cover the approved trailing window. If required periods are missing or incompatible, the ratio is unavailable.

## 6. US GAAP and IFRS considerations

The current implementation proves only the tags explicitly listed in section 2.3. The following are mapping-review concerns, not proposed new SEC concept mappings:

1. **Revenue and gross profit:** Revenue may be presented gross or net, with industry-specific recognition. Gross profit may not be a face-statement subtotal, particularly where expenses are classified by nature. Segment revenue is not additive to consolidated revenue if eliminations or intersegment sales exist.
2. **Operating profit:** US-GAAP operating income and IFRS operating profit labels can differ in included items and presentation. Do not map by label alone; verify definition, scope and issuer filing context.
3. **Net income attribution:** Consolidated profit/loss and amounts attributable to parent owners/non-controlling interests are not equivalent. The existing mapping combines concepts with different possible attribution; this deserves review before downstream ROE, EPS or margin use.
4. **Equity attribution:** Total equity including NCI is not interchangeable with parent-attributable equity. Numerator/denominator attribution must align for return ratios.
5. **Cash and restricted cash:** Cash-flow statements may reconcile cash, cash equivalents and restricted cash differently. Keep restricted status distinct if source facts permit; do not use restricted cash in net debt or quick ratio by default.
6. **Debt and leases:** Standard `totalDebt` includes interest-bearing borrowings and excludes lease liabilities. Capture lease liabilities separately; an optional lease-inclusive measure must use a distinct metric. Current mappings include lease-obligation concepts under `debt` without a financing-type dimension, so they cannot be treated as approved standard-debt mappings. Validate borrowing components and avoid double-counting current maturities before any aggregation.
7. **Cash-flow classification:** IFRS choices can differ from US-GAAP classification for interest/dividends, and issuers may present totals/components differently. Match actual reported statement classification; do not infer operating cash flow or capex from labels alone.
8. **Expenses and signs:** Taxonomy facts may represent income, expense, or cash outflow with different signs. A mapping-specific sign convention is necessary before deriving margins, EBITDA, FCF or coverage ratios. Raw source values remain untouched.
9. **EPS and shares:** Basic/diluted EPS and weighted-average shares are period measures and can be affected by split restatements, continuing operations and attribution. They are not interchangeable with instant shares outstanding.
10. **Non-GAAP disclosures:** EBITDA and adjusted EBITDA often use issuer-specific definitions, reconciliations, exclusions and add-backs. Company Facts does not guarantee a standardized fact for these measures. Filing/earnings-release extraction may be necessary, and reported adjustments must remain auditable.
11. **SEC scope:** Company Facts supplies standardized facts for a subset of standard taxonomies and does not expose every filing context, custom extension, dimensional fact or reconciliation. A valid Company Facts payload is not proof that every metric or period is covered.

For Canadian SEDAR+ issuers, the same SPDE keys can generally represent economically equivalent measures, but mapping must be based on the issuer's actual accounting standard, filing language, currency, reporting periods, dimensions and definitions. Canadian source coverage is a later investigation. The project status says no SEDAR+ adapter or verified public bulk API is established. A Canadian filing path may need document extraction rather than Company-Facts-style structured facts. No SEC coverage assumption should be applied to Canadian-only issuers. Do not introduce FMP Basic or Yahoo Finance as production dependencies.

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
| `cashAndEquivalents` | G | Current US-GAAP mappings exist; restricted/unrestricted status must be explicit, and unknown status is not eligible as unrestricted cash. |
| `shortTermInvestments` | S | Varies by issuer and instrument classification; not all marketable securities are cash equivalents. |
| `accountsReceivable` | S | Often disclosed but current/noncurrent, trade/other and net/gross distinctions matter. |
| `inventory` | S | Common for manufacturers/retailers; naturally absent or immaterial for many issuers. |
| `currentAssets`, `currentLiabilities` | G | Common statement totals; no current IFRS mapping. |
| `totalAssets`, `totalLiabilities`, `totalEquity` | G | Common totals; current implementation maps US-GAAP only, and equity attribution differs. |
| `debt` | S | Components may be disclosed in multiple tags/notes; current mappings cover US-GAAP only and currently mix lease/borrowing concepts. Future reviewed mappings must classify lease liabilities separately and exclude them from standard debt. |
| `leaseLiabilities` | S | May require balance sheet notes and maturity detail; no current normalized key/mapping exists. |
| `totalDebt` | N | No current tag mapping; standard SPDE total excludes leases and must be reconciled to non-overlapping borrowing components. |
| `leaseInclusiveTotalDebt`, `leaseInclusiveNetDebt` | C | Derived optional views; require separately classified borrowings and lease-liability components plus compatible unrestricted cash. |
| `goodwill`, `intangibleAssets` | S | Standard facts may be available but separate identifiable intangibles and goodwill vary by issuer and filing detail. |
| `sharesOutstanding` | S | Current US-GAAP DEI mapping exists; measurement date, share class and later events matter. |
| `revenueGrowth`, `netIncomeGrowth`, `dilutedEpsGrowth`, `grossProfitGrowth`, `operatingIncomeGrowth`, `ebitdaGrowth` | C | Derived from approved comparable-period metrics; issuer-reported growth is not substituted without definition matching. Growth metrics have metric-specific prior-period and sign-transition rules. |
| `grossMargin`, `operatingMargin`, `netMargin`, `freeCashFlowMargin` | C | Derived ratios; numerator/denominator scope and sign must match. |
| `freeCashFlow`, `freeCashFlowGrowth` | C | Free Cash Flow and its approved growth derivative inherit complete OCF/CapEx eligibility, exact period comparability and source-pair provenance; issuer-reported FCF growth is not a substitute. |
| `workingCapital`, `currentRatio`, `quickRatio`, `cashRatio` | C | Derived from compatible balance-sheet facts at the same measurement date; liquidity components may be restricted, overlap or lack eligibility evidence. Cash Ratio has approved component-eligibility and no-double-counting rules. |
| `operatingCurrentAssets`, `operatingCurrentLiabilities`, `operatingNetWorkingCapital` | U/C | Operating/non-operating classification is issuer- and presentation-dependent; require complete reviewed components and keep distinct from broad working capital. |
| `netDebt`, `debtToEquity`, `netDebtToEbitda`, `investedCapital` | C | Require explicit debt/lease/cash definitions; leverage ratio also needs a comparable TTM EBITDA series. |
| `returnOnEquity`, `returnOnAssets`, `returnOnInvestedCapital`, `assetTurnover`, `returnOnCapitalEmployed`, `nopatChangeToInvestedCapitalChange`, `reinvestmentRate` | C | Require approved income/flow operands and complete compatible balance observations; asset-based ratios require exact boundary dates. NOPAT change ratio and Reinvestment Rate are annual-only and depend on their approved operand policies. |
| `operatingCashFlowToNetIncome`, `interestCoverage` | C | Require compatible flow facts and denominator/sign rules; negative/zero denominators can make interpretation invalid. |
| `dilutedShareCountPremium`, `dilutedShareCountGrowth` | C | Require basic/diluted weighted-average shares, comparable periods and split/reorganization handling; the premium measures only a weighted-average share-count difference and growth is a proxy trend, neither is actual issuance. |
| `dividendPayoutRatio` | C | Requires eligible cash dividends paid to external equity holders, including NCI where applicable, and complete consolidated Net Income including NCI where consolidation applies. Annual-only; zero or negative Net Income makes the conventional ratio unavailable. Preserve dividend-class identity, evidence-supported economic magnitude and non-overlapping aggregation. |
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
| `dilutedShareCountPremium` | Annual diluted/basic weighted-average shares from the same fiscal period | Quarterly diluted/basic weighted-average shares from the same quarter | DURATION; measures the share-count premium, not realized issuance |
| `dilutedShareCountGrowth` | Annual YoY change in diluted weighted-average shares | Quarterly same-quarter-prior-year comparisons; sequential comparison is distinct | DURATION; proxy trend, not actual issuance |

SEC filings can report YTD durations rather than discrete quarters. The active normalizer can derive supported additive currency-amount flows by subtracting compatible cumulative values and preserves source links; it does not derive EPS or balance-sheet values by subtraction. Missing cumulative periods remain unavailable. For annual history, keep the reported fiscal-year period even when the annual observation is also used with a nine-month fact to derive Q4.

Five years of import range does not by itself prove five complete fiscal years are present. Coverage reporting should count complete, comparable issuer fiscal periods for each metric/dimension and distinguish fiscal-year lengths, stub periods, restatements and missing quarters.

## 9. Missing-data and coverage diagnostic recommendations

The following is a recommended candidate diagnostic vocabulary, not an approved exhaustive enum. Final labels and coverage denominators remain subject to the decision gate in section 11. Whatever labels are chosen, retain source facts and prior revisions:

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

## 10. Proposed Phase 1 implementation specification

Phase 1 targets SEC EDGAR Company Facts first for US financial statements. It is a narrow reported-fact ingestion and normalization milestone, not an implementation of the entire proposed catalog. It uses the approved version-controlled catalog and single mapping-registry architecture, but only individually validated source concepts and the minimum period/sign normalization needed for reliable history. No mapping or implementation change is authorized by this document.

### 10.1 Phase 1 source-data scope

The following is the bounded Phase 1 candidate set, not a scoring rule. A metric is enabled only after its exact source concept and issuer filing context pass the validation gate in section 10.3.

| Statement group | Phase 1 reported facts | Period kind and dimensions | Phase 1 boundary |
|---|---|---|---|
| Income and earnings | `revenue`, `netIncome`, `eps`, `weightedAverageShares`; capture `operatingIncome` and `depreciationAndAmortization` only where their reported definitions and scope are validated. | DURATION. Explicit `scope`; EPS and weighted-average shares require `basis=basic|diluted`; attribution and share class only where established by source evidence. | Preserve reported facts. Do not calculate growth, margins or EBITDA in Phase 1. |
| Operating cash generation | `operatingCashFlow`, `capitalExpenditure`. | DURATION, explicit scope, source currency/unit. | Preserve original signs. For capex, store/use a positive spend-magnitude candidate only through an explicit, reviewed mapping transformation; retain the raw sign and transformation provenance. Do not calculate FCF in Phase 1. |
| Liquidity | `cashAndEquivalents`, `currentAssets`, `currentLiabilities`. | INSTANT, explicit scope; cash restriction status must distinguish confirmed unrestricted, restricted and unknown. | Unknown cash restriction is never treated as unrestricted. Do not calculate quick/current ratios or net debt in Phase 1. |
| Borrowings and leases | `debt` observations only from the three borrowing-named concepts identified in section 2.3, after filing validation. | INSTANT, explicit scope and source-supported maturity; unknown scope is explicit, never `{}`. | Exclude the four mixed debt/lease concepts from standard debt unless filing evidence supports a borrowing-only split. No pure lease-liability mapping currently exists. Do not sum components into `totalDebt` until overlap and current-maturity treatment are validated. |
| Capital allocation | `dividendsPaid`, `shareRepurchases`, only where the source concept and common/preferred or share-class context are clear. | DURATION, explicit scope and source-supported class. | Preserve source signs; no payout, yield or capital-allocation ratio in Phase 1. |
| Supporting identity/balance facts | `sharesOutstanding`, `totalAssets`, `totalEquity` only where required by a validated source mapping and useful to preserve statement context. | INSTANT, explicit scope; share class/attribution when evidenced. | Do not treat issuer shares as listed-instrument/CDR units or infer missing attribution. These are not a mandate to map every available concept. |

`totalDebt` is standard borrowings excluding leases; a directly reported candidate may be retained only if its accounting definition and components reconcile to that rule. It currently has no SEC source tags. A derived total and lease-liability acquisition are outside Phase 1 unless a separately reviewed pure lease source is established. Standard net debt is `totalDebt - confirmed unrestricted cashAndEquivalents`; restricted cash and short-term investments are excluded by default. Net-debt calculation is also outside Phase 1.

### 10.2 History and period targets

- Preserve exact provider unit, currency, precision/value text, start/end dates, instant date, fiscal year/quarter labels and filing period. Do not convert currency or silently rescale values.
- Keep `INSTANT` balance facts distinct from `DURATION` flows. Preserve annual facts separately from standalone quarterly facts.
- Target five complete fiscal years and up to 20 quarters for available DURATION facts, subject to actual filing coverage. Capture INSTANT facts at each reported annual/quarter-end date.
- This is a data-acquisition target, not a scoring threshold or a change to the existing minimum-history policy (three years minimum; four also acceptable).
- Normalize a standalone quarter from cumulative observations only when facts are additive and match on issuer, provider concept, scope/dimensions, unit, currency and compatible fiscal boundaries. Keep annual facts and source observations intact; do not subtract EPS or balance-sheet values.
- Approved scope values are `consolidated`, `segment` and `unknown`. Do not guess scope. Phase 1 may normalize validated consolidated facts; segment normalization is deferred. If source scope cannot be established, preserve provider dimensions/raw facts and emit an explicit unknown-scope diagnostic; any normalized identity must carry `scope=unknown`, never `{}`.
- Attribution and other dimension vocabularies remain subject to section 11 review. Do not combine facts whose scope, attribution, share basis, class, maturity or restriction status is incompatible or unknown.
- Report achieved history by issuer, metric and dimensions. A five-year import request does not prove five complete years; no zero-fill or completeness claim based only on requested range.

### 10.3 Mapping-validation gate for US GAAP and IFRS

No concept is approved by a similar name, this proposal's coverage code, or a previous mapping alone. For each provider/taxonomy concept proposed for the registry, reviewers must verify:

1. Exact concept definition, taxonomy/version and reporting standard.
2. Whether it is an instant or duration, its start/end semantics, fiscal label and YTD/cumulative behavior.
3. Unit, currency, scale, precision and source sign convention.
4. Consolidated/segment scope and parent/NCI/common attribution, including whether the source has enough context to establish canonical dimensions. Tag, filing form and issuer identity alone do not prove consolidated scope; match the Company Facts observation to filing-level XBRL context using taxonomy/tag, unit, period and exact numeric value after interpreting filing transformations, scale and sign. When multiple contexts share those fact attributes, inspect each contextRef, entity, axes/members and filing statement/presentation evidence; numeric equality alone never establishes attribution. If candidates cannot be uniquely attributed, preserve them all and do not enable a consolidated mapping.
5. Whether the reported concept is the same business/accounting measure as the SPDE metric, including restricted cash, debt versus lease liability, expense versus cash-flow add-back, and total versus parent-attributable amounts.
6. Whether alternative tags overlap or can coexist in one filing. Define reviewed source-concept priority independently of reported-versus-derived preference; do not resolve conflicts by retrieval time or arrival order.
7. Representative annual and interim filing examples across issuers and periods, including amendments/restatements and unavailable/custom-tag cases.
8. A mapping record with source evidence, reviewer status, registry version, any explicit dimension/sign transform and regression tests.

Review US-GAAP and IFRS concepts independently. A US-GAAP mapping does not authorize an IFRS mapping, and vice versa. Phase 1 may defer a taxonomy/metric combination when actual filing evidence is insufficient. Any unreviewed concept remains unmapped and produces a coverage diagnostic. Use multiple representative US issuers and annual/interim filing examples, including a non-calendar fiscal year and amended/restated facts where available. Record which issuer/accession evidence supports each mapping; do not generalize one issuer's tag context to all issuers without validation.

### 10.4 Source provenance and formula reproducibility

Every immutable raw observation version must preserve provider/issuer identity, taxonomy and tag, exact raw value/text, source unit/currency, raw provider dimensions, period dates/fiscal labels, filing form/accession/date, source location/URL where available, retrieval time and content fingerprint. Each normalized reported revision must link to the exact raw observation version and identify the catalog/mapping-registry version and transformations used.

Derived standalone quarters must be marked derived, retain all cumulative-period operands and source links, and use deterministic exact-decimal arithmetic.

The current observation key includes issuer, taxonomy, tag, unit, start/end dates and filing identity (accession, or filed date/form when no accession is present); the content fingerprint includes the reported value and other version content. Exact repeats are idempotent, while different accessions remain distinct observations. The current implementation does not keep all selection questions separate: it chooses observation versions by source precision, then retrieval time, then fingerprint; within normalized candidates it prefers reported origin, provider priority, latest filing date, amendment status, algorithm version and mapping priority. Conflicts are reported only for different values tied at the highest rank. Thus retrieval time may select a differing version, and filing chronology may outrank mapping priority across concepts.

Phase 1 must implement and explicitly approve four independent stages in this order:

1. **Observation-version adjudication:** Within one observation identity/accession, exact content-fingerprint repeats are idempotent. If stored versions differ in value or other substantive content, preserve all versions and mark the observation unresolved; do not choose by retrieval time, source precision, database insertion order or fingerprint ordering. A correction can supersede a prior version only under a separately documented, authoritative source-correction rule. Retrieval time is audit metadata, not authority.
2. **Filing/restatement precedence:** Compare accessions only for the same exact taxonomy/tag and compatible unit, period and context. Distinguish:
   - **Formal amendment:** `/A` identifies an amended filing but is not enough by itself. Verify that the amendment addresses the relevant statement/fact; only the affected fact may supersede its prior value.
   - **Later filing explicitly revising a comparative:** A later annual/interim filing may supersede a prior-period value when the filing evidence explicitly presents that comparative as revised/restated and it matches the same concept and context.
   - **Repeated historical value:** An identical value repeated in a later filing is corroboration, not proof that the later filing supersedes the earlier one. Preserve both filing sources without creating a value conflict solely because the accessions differ.
   - **Unexplained conflict:** Different values without affirmative evidence establishing which value was revised remain preserved candidates and unselected.

   Filing chronology may organize the evidence but cannot alone establish precedence. Preserve prior normalized revisions and source links in every supersession case.
3. **Source-concept precedence:** After the valid filing-level fact for each concept is established, compare concepts mapped to the same canonical metric. A mapping priority may resolve candidates only if those exact concepts have been reviewed as semantically compatible, the priority is recorded in the versioned registry, and period, unit/currency, scope, attribution and context are compatible. Do not use filing recency across different concepts as concept precedence. Similar labels or extraction-list order are not authority; unresolved or equal-priority conflicts remain unselected.
4. **Reported-versus-derived selection:** Only after the reported facts are resolved, apply the separately approved origin policy. The proposed Phase 1 default is to prefer a validated reported standalone-quarter fact over a compatible cumulative-to-standalone derived quarter for the same metric, period and dimensions, while retaining both revisions; use the derived revision only when no eligible reported standalone fact exists. This does not authorize cross-metric calculations.

These are separate decisions: observation-version identity is not a filing amendment; filing chronology is not source-concept priority; and reported origin is not source authority. Until all applicable stage policies are explicitly approved, Phase 1 may persist immutable revisions and diagnostics but must not set a `currentRevisionId`. Any conflict unresolved at a stage remains visible and unselected. Structural payload completeness is not proof that every metric was available or authoritatively absent. Incomplete/malformed imports cannot withdraw prior selections; absence-based withdrawal requires an authoritative snapshot and verified metric/source-concept coverage for the affected period.

For a transformed reported capex fact, keep the exact original observation and sign unchanged. The normalized spend-magnitude revision remains `valueOrigin=REPORTED` because it is the same reported economic fact with a source-sign normalization, not a cross-metric calculation. Record a stable transformation identifier/version in `derivationParameters`, the transformation implementation version in `algorithmVersion`, and a non-null `derivationMethod` identifying a source transformation. Include that metadata and the exact source observation-version/content fingerprint in the revision fingerprint/key, and retain the `FinancialMetricSource` link. The exact operation (for example, negate versus preserve) must be reviewed per source concept; never apply `abs()` or accept an unexpected sign silently. A changed transformation version must create a reproducible new immutable revision.

The current schema supports this metadata without a migration: `NormalizedFinancialMetricRevision` has `valueOrigin`, `derivationMethod`, `algorithmVersion`, `derivationParameters` and `sourceFingerprint`, and `FinancialMetricSource` links to `FinancialObservationVersion`. Current reported-candidate creation hardcodes `reported-fact-v1`, leaves the method/parameters null, and fingerprints method, algorithm version and source versions but not parameters; mapping rows have no transform fields, and the normalizer does not apply sign transformations. A future implementation must populate the reviewed transform metadata and include its stable identifier, version and parameters in the fingerprint/revision-key inputs (directly or through hashed method/version fields). No schema change is required for the specified auditability.

### 10.5 Required Phase 1 regression tests

- Reported annual duration and instant observations retain exact units, currency, period dates, dimensions, raw values and filing provenance.
- Standalone quarterly observations remain distinct; cumulative-to-standalone conversion uses compatible operands and exact arithmetic, while missing/incompatible periods produce diagnostics.
- Basic/diluted EPS and weighted-average shares remain distinct; weighted-average shares are not replaced with instant shares outstanding.
- Raw signs are preserved. Approved capex sign transformations produce positive spend magnitude without changing the raw observation; unapproved transformations do not run.
- A Company Facts fact is never assigned consolidated scope from the endpoint alone. Tests cover XBRL scale/sign interpretation, distinct parent-only and unknown-context reasons, and a uniquely supported consolidated context.
- At least one real accession-backed fixture contains two or more filing contexts for the same concept and period with the same unit and exact transformed numeric value. Tests prove that contextRef resolution, entity, axes/members, and statement/presentation evidence—not numeric equality alone—determine attribution; when unique attribution cannot be demonstrated, all candidate contexts are retained and the fact remains unselected.
- Source-context evidence remains unchanged across a scope reassessment. A changed assessment-policy version creates a new revision; a changed canonical scope uses a new `dimensionsKey` identity, while the original observation version and prior revisions remain intact.
- Lease liabilities remain distinct from borrowings; the four mixed debt/lease mappings are excluded from standard debt unless a tested filing-level split is approved; overlapping current maturities are not double-counted.
- Observation-version adjudication: exact duplicates are idempotent; different substantive versions for the same observation identity/accession remain unresolved regardless of retrieval time or source precision.
- Filing/restatement precedence distinguishes relevant formal amendments, later filings explicitly revising comparative values, repeated identical historical values, and unexplained conflicts. A repeated value is corroboration, not supersession; unexplained differing values remain preserved and unselected. `/A` or chronology alone does not establish precedence.
- Source-concept precedence: only reviewed compatible concepts use registry priority; a newer filing for another concept does not automatically win, and unresolved/equal-priority values stay unselected.
- Reported-versus-derived preference is tested only after the preceding stages. A reported standalone quarter and a derived standalone quarter both retain revisions and links.
- Missing metrics, unavailable periods and incomplete/malformed Company Facts snapshots produce explicit diagnostics. Structural completeness alone cannot withdraw prior selections; absence-based withdrawal requires verified metric/source coverage.
- Repeated imports/normalization are idempotent and do not overwrite configured catalog/mapping customizations.
- For each Phase 1 mapping, compare normalized output against actual cited SEC filing values, units, periods, dimensions and signs for representative US issuers. Include at least one real accession-backed multiple-context fixture with identical concept, period, unit and transformed value.
- All database-backed API tests use the verified isolated disposable test database workflow. Never target `dev.db` or the existing `test.db`.

### 10.6 Explicit Phase 1 exclusions and deferred metrics

- No SPDE scoring, valuation, portfolio decisions, or changes to criteria, weights, thresholds or missing-data policy.
- Market prices, market capitalization, enterprise value and valuation ratios remain in the market/valuation domains. Forecasts and analyst/management expectations remain in the forecast domain. These domains may consume the approved historical financial metrics as inputs.
- No FCF, EBITDA, total-debt aggregation, net-debt, growth, margin, liquidity, leverage, return, payout or share-overhang calculations. Their formulas and approved definitions remain documented for later phases; standard EBITDA, FCF, total debt and net debt definitions in this proposal remain the intended direction.
- Adjusted EBITDA remains a separate optional issuer-reported metric requiring its reconciliation; no standard SEC Company Facts coverage is assumed.
- ROIC's semantic methodology is approved in decision record section 36; calculation implementation remains unauthorized pending separate review and explicit authorization.
- Segment normalization, generalized raw-dimension translation, broad custom-XBRL concept discovery/document extraction, SEDAR+ adapter and Canadian source integration are deferred. The minimal accession-level filing-context lookup required to classify Phase 1 facts is included as a scope-validation prerequisite.
- No FMP Basic or Yahoo Finance production dependency.
- No automatic legacy `FinancialRecord` backfill or issuer-link inference.

### 10.7 Implementation-ready Phase 1 checklist

- [ ] Limit implementation to the Phase 1 reported-fact candidates in section 10.1; do not enable every metric listed in the wider catalog.
- [ ] Use SEC EDGAR Company Facts first. Do not add FMP Basic, Yahoo Finance or a Canadian provider.
- [ ] Establish the version-controlled catalog and single mapping-registry workflow; persist deployed versions without overwriting manual customizations or disabled mappings.
- [ ] Before assigning consolidated scope, establish a reproducible accession-level match from each Company Facts fact to filing context. Preserve all candidates when attribution is not unique; distinguish positively identified parent-only facts (`PARENT_ONLY_SCOPE_UNSUPPORTED`) from missing, unavailable or ambiguous context. Require the real multiple-context fixture in section 10.5; numeric equality alone never establishes scope.
- [ ] For each enabled `us-gaap` or `ifrs-full` concept, review exact definition, filing context, unit/currency, period kind, dimensions, sign, duplicates and amendments independently. Treat the three borrowing-named tags as candidates only; exclude all four combined debt/lease tags from standard debt absent a validated split.
- [ ] Validate each enabled mapping against actual annual and interim SEC filings from representative US issuers; preserve issuer/accession evidence and compare exact reported values.
- [ ] Keep raw observations immutable and preserve filing, period, source-dimension, accession-context evidence and retrieval provenance. Keep canonical scope out of the source envelope; store it in `dimensionsKey` and store versioned assessment basis/policy/evidence references on the normalized revision. Retrieval time is never source precedence.
- [ ] Include scope-assessment metadata and source evidence fingerprints in revision fingerprint/key inputs. Reassessment creates a new immutable revision; a changed scope creates a new normalized identity. Do not update an existing `FinancialObservationVersion` or normalized revision.
- [ ] Normalize only supported reported facts and compatible annual/quarterly periods; derive standalone quarters only from complete compatible cumulative operands.
- [ ] Implement the per-concept reviewed capex transformation as a `REPORTED` source-transformed revision, recording transformation ID/version, implementation version, source fingerprint and source-observation link; preserve raw sign and reject unexpected signs.
- [ ] Keep reported and derived revisions distinct; Phase 1 derives standalone quarters only and does not calculate cross-metric financial formulas.
- [ ] Obtain explicit approval and version each of the four selection policies: observation-version adjudication, filing/restatement precedence, source-concept precedence, and reported-versus-derived preference.
- [ ] Do not assign a `currentRevisionId` until all applicable selection policies are explicitly approved and implemented. Until then, persist revisions with `UNSELECTED` or `CONFLICT` status. Preserve old revisions; incomplete snapshots or absent metric facts cannot alone withdraw prior selections. Report invalid, missing, ambiguous and unsupported data explicitly.
- [ ] Add focused isolated regression tests from section 10.5, including filing-evidence comparisons, and verify idempotency.
- [ ] Report actual annual/quarterly coverage by metric and dimensions without asserting unapproved coverage thresholds or changing scoring.

## 11. Decision classification and remaining gates

The companion [decision record](./financial-metric-catalog-decisions.md) classifies each topic as already decided, a proposed default requiring explicit approval, a deferred implementation decision, or an open question requiring further research. Only unresolved items that are prerequisites to Phase 1 block its start. TTM ratios, segment data, Canadian source work, FX conversion, coverage thresholds and scoring are not Phase 1 prerequisites. ROIC has an approved semantic methodology; its implementation remains outside this proposal's authorization. The current Company Facts adapter cannot establish scope, current source-version selection uses retrieval time, and current candidate ranking does not apply reviewed concept precedence before filing chronology; those behaviors must be addressed before normalized selections are considered implementation-ready.

1. **OCF-to-net-income key — already decided; formula details deferred:** Use `operatingCashFlowToNetIncome`. The proposed ratio is `operatingCashFlow / netIncome`; interpretation and handling of zero, negative or near-zero net income belong to the derived-metric phase and do not block Phase 1.
2. **Diluted-share metrics — already decided:** Use `dilutedShareCountPremium = (diluted weighted-average shares / basic weighted-average shares) - 1`; keep it distinct from actual issuance or realized dilution. Keep `dilutedShareCountGrowth` separate as a proxy trend.
3. **Working capital — already decided:** `workingCapital = currentAssets - currentLiabilities`; keep it distinct from the separately approved `operatingNetWorkingCapital` policy in section 16 and decision record section 42. Its approved component-classification rules are closed; no further research gate remains for this metric.
4. **Reported-versus-derived selection — proposed Phase 1 default requiring explicit approval:** Preserve distinct revisions; for an otherwise identical period/dimension, prefer a validated reported standalone-quarter fact over a derived quarter and retain the derived revision as fallback. The general current-selection policy for different source identities remains governed by reviewed source precedence and unresolved conflicts; reported origin must not outrank a higher-authority source concept automatically. Reconciliation is required before accepting reported EBITDA/FCF as equivalent.
5. **Debt components — mapping safety now specified; source eligibility remains an open validation task:** The three configured borrowing concepts (`ShortTermBorrowings`, `LongTermDebtCurrent`, `LongTermDebtNoncurrent`) are candidates only after actual filing validation. Exclude the four configured combined debt/lease concepts from standard debt unless filing evidence permits a borrowing-only split. `totalDebt` has no current SEC tags; no pure lease-liability or IFRS debt mapping exists. Do not double-count current maturities. Other categories such as supplier finance remain deferred research. `leaseInclusiveTotalDebt` remains a proposed optional key.
6. **Dimensions — core identity rules already decided; remaining vocabularies are deferred per metric:** Scope values `consolidated`, `segment` and `unknown`, share basis `basic|diluted`, and cash restriction `restricted|unrestricted` are established. `{}` is reserved for genuinely dimensionless metrics. Unknown cash restriction is never eligible as unrestricted; whether to encode it as a dimension or diagnostic, plus attribution, class, maturity and comparison values beyond source-supported facts, need only be resolved for a validated metric mapping. Never guess or collapse unknown context.
7. **ROIC — semantic methodology approved:** The approved formula, NOPAT/tax treatment, Invested Capital definition, opening/closing balance policy and lease treatment are recorded in decision record section 36. This does not authorize mappings, calculations or implementation.
8. **TTM representation — deferred implementation decision:** Full period-level operand provenance is established. Whether the current period and metadata model is sufficient or an explicit trailing-duration representation is needed must be evaluated before implementing TTM ratios.
9. **Formula/config version persistence — technical capability confirmed; implementation remains required:** Version-controlled configuration is authoritative. Existing revision fields can store formula/transform identifiers, versions and parameters and fingerprints; source relationships preserve operands. Current code does not yet populate all registry/config versions for reported facts or source transformations. No Phase 1 schema change is required for capex transform provenance; any new requirement beyond these fields needs a separate proposal.
10. **Segment data — deferred implementation decision:** Stable segment identity, eliminations and source dimensions require further research. No segment normalization is in Phase 1.
11. **Coverage diagnostics and thresholds — missing-data behavior already decided; thresholds are deferred:** Missing values are never zero and incomplete sources do not prove absence. Phase 1 must report explicit per-metric/per-period limitations and must not withdraw on structural completeness alone. Coverage denominators, confidence thresholds and broader diagnostic taxonomy are not Phase 1 prerequisites and must not affect scoring in this milestone.
12. **Canadian source availability — open question requiring further research:** SEDAR+ permissions, access, document structure, issuer coverage and attainable history must be investigated in a later milestone.
13. **FX conversion — deferred domain decision:** Preserve source currency and do not combine currencies. Any downstream FX source, timing and conversion policy requires separate approval; no conversion is assumed here.
14. **FCF — formula already decided; SEC source mapping requires further research:** `operatingCashFlow - capexSpendMagnitude`; capex magnitude must use an explicit reviewed transformation and raw sign remains preserved. Exact source concepts and transforms require filing validation.
15. **Standard EBITDA — already decided:** `operatingIncome + depreciationAndAmortization` where compatible; retain reported EBITDA separately and accept it only after reconciliation; adjusted EBITDA remains separate.
16. **Net debt — already decided:** `totalDebt - confirmed unrestricted cashAndEquivalents`; exclude restricted cash and short-term investments by default.
17. **Provider sequence — already decided:** SEC EDGAR first for US statements, Canadian source coverage later; FMP Basic and Yahoo Finance are not production dependencies.
18. **Capex sign-transform representation — technically specified; implementation required:** Keep the raw observation unchanged; represent the normalized sign-adjusted value as `REPORTED` with a source-transformation method, transformation ID/version and parameters in `derivationParameters`, implementation version in `algorithmVersion`, and source-version fingerprint/link. Include transform identity/version/parameters in the stable fingerprint/revision-key inputs. Existing schema supports this. Exact sign operation remains per-concept filing validation, not an open schema decision.
19. **SEC scope evidence and reassessment — handling rule decided; lookup implementation remains a Phase 1 prerequisite:** Company Facts does not expose context references or dimensions, so it cannot establish consolidated scope on its own. Preserve immutable endpoint/filing evidence in the versioned source-context envelope; store canonical scope in `dimensionsKey` and assessment basis, policy versions and evidence references in revision metadata, included in revision fingerprints. Existing fields support this without a migration. The lookup must be implemented and tested before enabling consolidated mappings; reassessment must create new normalized history rather than mutate source or prior revision records.
20. **Observation-version, filing/restatement and source-concept policies — each requires explicit Phase 1 approval:** Keep these as separate stages: conflicting versions of one observation are not resolved by retrieval time; filing chronology applies only within the same concept and requires evidence of amendment/restatement; registry priority applies only among reviewed compatible concepts. Unresolved candidates remain unselected. The separate reported-versus-derived policy is classified in item 4.

## 12. Files inspected

- [AGENTS.md](../AGENTS.md)
- [SPDE-PROJECT-STATUS.md](./SPDE-PROJECT-STATUS.md)
- [financial-metric-catalog-decisions.md](./financial-metric-catalog-decisions.md) (companion decision record)
- [schema.prisma](../apps/api/prisma/schema.prisma)
- [financial-catalog.ts](../apps/api/src/providers/financial/financial-catalog.ts)
- [financial-catalog.test.ts](../apps/api/src/providers/financial/financial-catalog.test.ts)
- [financial-dimensions.ts](../apps/api/src/providers/financial/financial-dimensions.ts)
- [financial-normalizer.ts](../apps/api/src/providers/financial/financial-normalizer.ts)
- [financial-normalization-service.ts](../apps/api/src/providers/financial/financial-normalization-service.ts)
- [sec-facts-service.ts](../apps/api/src/providers/sec/sec-facts-service.ts)
- [sec-observation-key.ts](../apps/api/src/providers/sec/sec-observation-key.ts)
- [sec-observation-persistence.ts](../apps/api/src/providers/sec/sec-observation-persistence.ts)
- [sec-quarter-normalizer.ts](../apps/api/src/providers/sec/sec-quarter-normalizer.ts)
- [sec-import-routes.ts](../apps/api/src/routes/sec-import-routes.ts)
- [seed.ts](../apps/api/src/seed.ts)

## 13. Approved Batch 3 — Liquidity and balance-sheet foundations

**Status (2026-12-08):** All eight metrics below received final user semantic approval under Architect Consolidated Semantic Revision 3 after three independent Repository Engineer review rounds. Classifications are unchanged. Their canonical definitions, evidence requirements, limitations and approval boundaries are recorded in section 39 of [financial-metric-catalog-decisions.md](./financial-metric-catalog-decisions.md).

| Metric | Canonical key | Classification |
|---|---|---|
| Cash and Cash Equivalents | `cashAndEquivalents` | Core |
| Short-Term Investments | `shortTermInvestments` | Supporting |
| Accounts Receivable | `accountsReceivable` | Supporting |
| Inventory | `inventory` | Supporting |
| Current Assets | `currentAssets` | Core |
| Current Liabilities | `currentLiabilities` | Core |
| Borrowings | `debt` | Supporting |
| Lease Liabilities | `leaseLiabilities` | Supporting |

**Approved shared safeguards:** Reported-only canonical subtotals and carrying amounts; no reconstruction from partial components; explicit cash restriction and cash/investment separation; net receivables only, without gross-minus-allowance calculation; distinction between `debt` and `totalDebt`; separate lease-liability identity; no automatic component aggregation or double counting; preservation of original issuer classifications and immutable revision history. Existing working-capital, standard debt and net-debt decisions remain unchanged.

**Governance:** Semantic approval is complete. This proposal and the companion decision record were updated under the user's separate documentation-only authorization on 2026-12-08. No source mappings, calculations, tests, parsers/resolvers, normalization or observation selection, database/schema changes, ingestion, scoring, valuation or implementation are authorized.

## 14. Approved Batch 4 — Liquidity and leverage

**Status (2026-12-08):** All six metrics below received final user semantic approval under Architect Consolidated Semantic Revision 4 following independent Repository Engineer review. Their approved definitions, safeguards, limitations and provenance requirements are recorded in section 40 of [financial-metric-catalog-decisions.md](./financial-metric-catalog-decisions.md). Classifications are unchanged.

| Metric | Canonical key | Classification | Semantic status |
|---|---|---|---|
| Current Ratio | `currentRatio` | Core | Approved |
| Quick Ratio | `quickRatio` | Core | Approved |
| Cash Ratio | `cashRatio` | Supporting | Approved |
| Net Debt | `netDebt` | Core | Approved |
| Debt-to-Equity | `debtToEquity` | Supporting | Approved |
| Net Debt-to-EBITDA | `netDebtToEbitda` | Supporting | Approved |

**Approved policy summary:** Current Ratio uses complete reported current assets/current liabilities. Quick Ratio uses confirmed eligible unrestricted cash and cash equivalents, individually eligible short-term investments and reported current net trade receivables; it excludes inventory and prepayments, prohibits `currentAssets - inventory` as a proxy, and requires a completeness safeguard for potentially material unresolved components. Cash Ratio counts eligible unrestricted cash resources once only: a reported combined cash-and-cash-equivalents balance is not supplemented by a separately reported component unless distinct non-overlap is evidenced. Restricted/indeterminate cash is excluded; short-term investments require demonstrated liquidity, unrestricted availability and value stability. Net Debt uses standard total debt less confirmed unrestricted cash and cash equivalents; lease liabilities and short-term investments remain excluded under the existing standard definitions. Debt-to-Equity uses consolidated total equity including NCI; non-positive equity makes the ratio unavailable, while a small positive denominator requires a sensitivity warning. Net Debt-to-EBITDA uses positive eligible EBITDA and includes only the narrowly approved exception for directly issuer-reported TTM EBITDA as this metric's operand; a fiscal-year observation ending on the reporting date may be used only as a clearly identified fiscal-year proxy, preserving actual period duration and provenance.

**Existing decisions preserved:** Standard `totalDebt` excludes lease liabilities and avoids current-maturity double counting. Standard `netDebt` subtracts only confirmed unrestricted cash and cash equivalents; short-term investments remain excluded by default. The scoped TTM exception does not alter the general approved `ebitda` policy or authorize TTM construction.

**Governance:** Semantic approval is complete. The user separately authorized this documentation-only update on 2026-12-08. No source mappings, calculations, tests, parsers/resolvers, normalization or observation selection, database/schema changes, ingestion, scoring, valuation or implementation are authorized. Those require separate review and explicit authorization.


## 15. Approved Batch 5 — Capital efficiency and returns

**Status (2026-12-11):** Batch 5 Consolidated Revision 1, including all four Repository Engineer refinements (R1–R4), remains the governing proposal for the other Batch 5 metrics. Final user semantic approval is complete for Asset Turnover, ROCE, NOPAT Change-to-Invested Capital Change Ratio, Operating Net Working Capital and Reinvestment Rate. Reinvestment Rate Revision 3 is recorded in section 44 of `docs/financial-metric-catalog-decisions.md`. EVA and ROIC–WACC Spread remain conditional; WACC is deferred pending a separate methodology proposal. The seven Batch 5 classifications remain unchanged. Final ROCE Methodology Proposal Revision 3 is recorded in section 41.2; the approved NOPAT Change-to-Invested Capital Change Ratio methodology is recorded in section 41.3.

| Metric | Canonical key | Classification | Semantic status |
|---|---|---|---|
| Asset Turnover | `assetTurnover` | Core | Approved |
| Return on Capital Employed | `returnOnCapitalEmployed` | Supporting | Approved |
| NOPAT Change-to-Invested Capital Change Ratio | `nopatChangeToInvestedCapitalChange` | Supporting | Approved |
| Reinvestment Rate | `reinvestmentRate` | Supporting | Approved |
| Weighted Average Cost of Capital | `weightedAverageCostOfCapital` | Supporting | Deferred |
| Economic Value Added | `economicValueAdded` | Supporting | Conditional |
| ROIC–WACC Spread | `roicWaccSpread` | Core | Conditional |

**Governing proposal and refinements:** Consolidated Revision 1 remains the governing semantic proposal for the other Batch 5 metrics. R1 requires exact Revenue-period opening/closing Total Assets boundaries for Asset Turnover. R3 preserves original CapEx signs, transformation provenance and policy version, prohibits duplicate sign conversion, and forbids inference of ambiguous signs. R4 requires explicit WACC capital-weight and financing-component treatment, measurement-period conventions, capital-structure changes and EVA capital-charge duration. ROCE is governed separately by final approved Methodology Proposal Revision 3, including the four refinements from the second Engineer review and the final clarification that relevant earnings must already be included in eligible issuer-reported EBIT; SPDE must not add, estimate or reconstruct earnings to force numerator-denominator compatibility. NOPAT Change-to-Invested Capital Change Ratio is governed by the approved annual-only methodology in section 41.3 of the decision record; its denominator is the net change in actual closing Invested Capital, not capital deployed, and it remains descriptive rather than a realized or causal return measure.

**Outstanding methodology dependencies:** Operating Net Working Capital is now approved and recorded in section 42 of `docs/financial-metric-catalog-decisions.md`; this point-in-time balance policy does not approve a change calculation or Reinvestment Rate numerator. Reinvestment Rate still requires compatible eligible capital-investment and capital-consumption measures, a complete numerator and its own methodology approval. Existing Working Capital and approved gross CapEx must not be substituted or redefined. WACC requires a separate methodology proposal and independent approval. EVA requires compatible capital-base, WACC-period and capital-charge conventions. ROIC–WACC Spread requires compatible ROIC/WACC measurement periods; approved quarterly ROIC remains non-annualized.

**Safeguards:** All previously approved metric policies remain unchanged. Capital Employed is not Invested Capital; Operating Income is not automatically EBIT; Operating Net Working Capital is not inferred; gross CapEx is not net CapEx. Missing or ambiguous inputs are not zero. No unsupported reconstruction, proxy substitution, annualization, sign manipulation, hidden normalization or unapproved period aggregation is permitted.

**Governance:** Final semantic approval is complete with the metric-specific statuses above. The user separately authorized this documentation-only update on 2026-12-09. No mappings, parsers/resolvers, normalization or observation selection, calculations, tests, schema/database changes, ingestion, scoring, valuation or implementation are authorized. Those require separate review and explicit authorization.

## 16. Approved prerequisite — Operating Net Working Capital

**Status (2026-12-11):** Operating Net Working Capital received final user semantic approval under Architect Revision 2 following independent Repository Engineer review. Canonical key: `operatingNetWorkingCapital`. Classification: Supporting. The approved definition and detailed limitations are recorded in section 42 of `docs/financial-metric-catalog-decisions.md`.

**Approved point-in-time formula:** `Operating Current Assets − Operating Current Liabilities`.

The metric represents eligible operating current assets less eligible operating current liabilities at an actual reporting date. Its policy requires issuer-supported classification by economic substance and applicable accounting framework; complete population evidence; reconciliation of included, excluded, mixed/unclassified and residual balances; preservation of original signs; and exact reporting-date, scope, currency and unit provenance.

**Approved clarifications:** Reconciliation must account for the complete reported current-asset or current-liability population, not merely a partial list of operating components. Negative individual balances are not automatically excluded where their economic meaning, carrying amount and operating classification are established; no automatic sign conversion is permitted. A valid point-in-time observation remains eligible even if an acquisition or disposal makes a comparison with another date unsuitable.

**Existing policies preserved:** `workingCapital = currentAssets - currentLiabilities` remains a distinct metric. The approved `currentAssets`, `currentLiabilities`, accounts receivable, inventory, cash, short-term investments, debt, lease-liability and income-tax policies are unchanged. Candidate concepts `operatingCurrentAssets` and `operatingCurrentLiabilities` are not separately approved metrics or mappings.

**Reinvestment Rate boundary:** At the time of this Operating Net Working Capital approval, that point-in-time policy did not approve a change calculation or Reinvestment Rate numerator. Reinvestment Rate was subsequently reviewed and separately approved under Architect Revision 3, recorded in section 18 of this proposal and section 44 of the decision record. This later approval does not modify the approved Operating NWC population or prerequisite policy.

**Governance:** Semantic approval is complete. Documentation-only updates to the three governing documents were separately authorized on 2026-12-11. No source mappings, parsers/resolvers, normalization or observation selection, calculations, tests, schema/database changes, ingestion, scoring, valuation or implementation are authorized. Those require separate review and explicit authorization.


## 17. Approved prerequisites — Capital Investment and Capital Consumption

**Status (2026-12-11):** Eligible Capital Investment and Eligible Capital Consumption received final user semantic approval under Architect Proposal Revision 2 following independent Repository Engineer review. The Engineer found no material blockers. The four accepted clarifications are included: consumption covers eligible opening assets and eligible assets acquired during the period; assets held for sale, financial investments and other non-operating assets remain excluded absent separate approval; partial evidence cannot be represented as complete when material eligible populations are missing; and actual reported duration periods/boundaries are preserved without quarterly aggregation, annualization or period construction.

**Eligible Capital Investment:** Separately identifiable, issuer-recognized additions to eligible operating long-lived assets, supported by asset identity/category, operating classification, recognition event, carrying amount, period and entity-scope evidence. Eligible candidates include PP&E, operating intangibles, recognized ROU assets, qualifying natural-resource assets and other identifiable long-lived operating assets with established treatment. Goodwill, assets held for sale, financial investments and other non-operating assets are excluded absent separate approval. Cash and noncash additions, actually capitalized internally generated assets, recognized ROU additions, identifiable acquired assets and qualifying construction-in-progress/natural-resource additions may qualify. Transfers, FX, revaluations, impairments, reclassifications, disposals and other non-addition movements are not automatically investment. Capitalized borrowing costs are included only within the recognized asset carrying amount, not separately.

**Eligible Capital Consumption:** A separately evidenced subset of canonical depreciationAndAmortization, limited to P&L-recognized depreciation, amortization and depletion attributable to the eligible asset population. It does not redefine or replace canonical D&A. Asset-category attribution must be supported by issuer evidence; no estimated or proxy allocation of combined D&A is permitted. Consumption includes qualifying expense on eligible opening assets and eligible assets acquired during the period. D&A capitalized into inventory or another asset is included only when subsequently recognized in P&L. Goodwill and other excluded/non-operating asset consumption, impairment/reversals and disposal gains/losses are excluded from ordinary compatible consumption.

**Compatibility and limitations:** Require compatible asset categories, recognition bases, operating classification, actual reporting duration and boundaries, consolidated scope, currency, units and provenance. Acquired assets require identifiable acquisition-date carrying amount, separation from goodwill/unallocated consideration and only actual post-acquisition P&L consumption; no pre-acquisition estimate or pro forma reconstruction. ROU additions may be matched to attributable ROU depreciation; lease liabilities/payments/interest are not substitutes. Disposals and other movements are separately identified. Missing components are not zero; valid partial evidence cannot be presented as a complete measure where material populations are missing. Investment minus consumption, if separately approved later, would not equal the change in the asset base or constitute a complete roll-forward.

**Governance:** These two prerequisite definitions are semantically approved as separate prerequisites. Existing CapEx, D&A, Operating NWC, Invested Capital and NOPAT policies remain unchanged. Their approval alone did not authorize aggregation/subtraction, a combined net-reinvestment numerator, an Operating NWC change calculation, Reinvestment Rate, mappings, calculations, tests, schema/database changes, ingestion, scoring, valuation or implementation. Reinvestment Rate was subsequently separately approved under Architect Revision 3 in section 18; that approval does not alter these prerequisite definitions.

## 18. Approved Reinvestment Rate

**Status (2026-12-11):** Reinvestment Rate (`reinvestmentRate`), classification Supporting, received final user semantic approval under Architect Revision 3 following independent Repository Engineer review. The Engineer found no material blockers. The full approved methodology is recorded in section 44 of `docs/financial-metric-catalog-decisions.md`.

**Approved annual-only formula:**

`NetReinvestment = CapitalInvestmentMagnitude − CapitalConsumptionMagnitude + ChangeOperatingNWC`

`ChangeOperatingNWC = ClosingOperatingNWC − OpeningOperatingNWC`

`ReinvestmentRate = (NetReinvestment / NOPAT) × 100`

The numerator combines eligible recognized additions to operating long-lived assets, less eligible P&L-recognized consumption, plus the change in approved Operating NWC. The denominator must be positive, complete annual NOPAT for the same fiscal year.

**Sign and source preservation:** Capital Investment and Capital Consumption are expressed as positive economic magnitudes for the formula. Preserve original reported values and signs separately. A differently signed source may be transformed only when issuer/source evidence establishes its qualifying economic meaning; transformations must be explicit, justified, traceable and versioned. Blanket ABS(), automatic sign reversal, inferred direction and overwriting original observations are prohibited. If the required orientation cannot be established, withhold the affected component and combined result. Operating NWC uses approved economic carrying values and closing less opening.

**Period, compatibility and completeness:** Annual-only, with exact fiscal-year flows and actual opening/closing Operating NWC observations at the fiscal-year boundaries. Require complete compatible investment and consumption populations by eligible asset category, operating classification, scope, accounting basis, currency, units and period; both NWC balances and annual NOPAT must independently qualify. Missing is not zero. No quarterly aggregation, YTD substitution, TTM, annualization, interpolation or reconstruction.

**Events and interpretation:** Acquisition-related NWC remains in the reported change and is disclosed separately where evidence permits; the result may include organic and acquired activity and is not purely organic. Assess material acquisitions, disposals, FX, impairments, revaluations, reclassifications and scope/accounting changes; withhold where effects prevent defensible interpretation. Positive, zero and negative numerators are valid. Zero or negative NOPAT requires withholding the rate; very small positive NOPAT requires sensitivity assessment. The rate is not capped at 0–100%.

The result is a methodology-defined eligible net operating reinvestment indicator, not a cash-flow ratio, realized return on new capital, complete asset-base roll-forward, discretionary deployment measure or complete Invested Capital reconciliation. Capital Investment less Capital Consumption does not equal the change in eligible asset carrying value.

**Lineage and governance:** Preserve exact source observation/revision identifiers, original values/signs, transformation identifiers and evidence, exact periods and boundaries, NWC opening/closing observations, annual NOPAT revision, formula version, scope, currency/units, framework, precision before display rounding, completeness/coverage, events, limitations and withholding reasons. Keep all numerator components separately visible. Approved Capital Investment, Capital Consumption, CapEx, D&A, Operating NWC, Invested Capital, NOPAT, ROCE and NOPAT Change-to-Invested Capital Change Ratio policies remain unchanged. Semantic approval does not authorize mappings, calculations, tests, schema/database changes, ingestion, scoring, valuation, implementation or production use.

## 19. Approved Income Tax Expense (`incomeTaxExpense`)

**Status (2026-12-12):** The revised Income Tax Expense definition received final user semantic approval following independent Repository Engineer review. Findings D (issuer-level scope exception) and E (revision supersession) are resolved. The complete approved policy is recorded in section 45 of `docs/financial-metric-catalog-decisions.md` and summarized in the Income Tax Expense policy in `docs/SPDE-PROJECT-STATUS.md`.

**Canonical measure:** Income tax expense or benefit recognized in P&L for the reporting period under the applicable accounting framework and the issuer's complete eligible financial reporting presentation. Both expenses and benefits qualify. Include continuing and discontinued operations when both form part of the complete P&L result.

**Scope:** Use complete consolidated reporting where consolidated statements are required or presented. Where the issuer has no subsidiaries and is not required to prepare consolidated statements, its complete issuer-level P&L presentation may qualify. Parent-only statements cannot substitute where consolidation is required; segment-only and other partial scopes are ineligible.

**Recognition and composition:** Only income taxes classified as such under the applicable framework and recognized in P&L qualify. OCI and direct-equity tax are excluded. Current/deferred components may be aggregated only when complete, mutually exclusive, P&L-recognized, compatible and reconciled or demonstrably related to the same complete P&L amount. Preserve component signs and unusual/discrete items; do not normalize.

**Completeness and reported-only treatment:** Include discontinued-operation tax when it forms part of the complete P&L result and is established by issuer evidence; never infer it from after-tax discontinued results. Prefer a complete reported total. No estimation or derivation from pretax income, net income, tax rates, cash taxes, tax balances or incomplete components. Preserve duration periods, reported signs, precision, currency, units, scaling and provenance. YTD is not a standalone quarter; standalone-quarter derivation and TTM are deferred.

**Revision identity:** Supersession follows the identity of the complete P&L measure, not identical current/deferred component breakdowns. A changed component allocation or presentation does not by itself prevent supersession when issuer evidence establishes that the complete measure remains semantically equivalent. Changes to reporting scope, P&L recognition, complete operations coverage or other substantive measure identity do not constitute ordinary revisions of the same measure.

**Governance:** Semantic approval is complete. This documentation-only update does not authorize mappings, parsers/resolvers, normalization or observation selection, calculations, tests, schema/database changes, ingestion, scoring, valuation, implementation or financial production use.
## 20. Approved Batch 7 — supporting derived ratios

**Status (2026-12-13):** All five Batch 7 metrics received final user semantic approval following independent Repository Engineer reviews. Documentation-only updates to the proposal, decision record and project-status document are complete and verified on `main`. Their approved definitions and classifications are recorded in section 46 of `docs/financial-metric-catalog-decisions.md` and summarized in section 36 of `docs/SPDE-PROJECT-STATUS.md`. All five are classified Supporting. This section records semantic definitions only; it does not approve source mappings, calculation implementation, resolver behavior, schema/database changes, tests, scoring, valuation or production use.

### 20.1 Interest Coverage (`interestCoverage`) — Supporting

**Formula:** `Operating Income ÷ Interest Expense Magnitude`.

Use only approved canonical `operatingIncome` and `interestExpense` observations. Both must independently qualify and match issuer, complete consolidated reporting scope, applicable accounting framework, period boundaries and duration, currency, units/scale, and compatible continuing/discontinued-operation presentation. The numerator must be established by issuer evidence as operating income before, and not already incorporating, the same gross Interest Expense used as the denominator. Do not add back, reconstruct or otherwise adjust Operating Income to force this relationship. Applicability follows the evidenced economic relationship, not an industry label; financial institutions are neither automatically included nor excluded.

The denominator is a positive economic magnitude only when issuer/source evidence establishes that interpretation. Preserve the canonical Interest Expense raw value and sign. No blanket ABS(), automatic sign reversal, assumed sign convention, net-interest substitution or cash-interest-paid substitution is permitted. Zero, negative or directionally ambiguous denominator values are unavailable. A negative eligible Operating Income remains signed and produces a negative ratio; do not floor or normalize it.

Annual and issuer-reported standalone-quarter observations are eligible only when both operands independently qualify for the exact same period. YTD/standalone-quarter mixing, annualization and TTM are excluded. Preserve both operand observation/revision identities, raw values and signs, any already-authorized evidence-based magnitude transformation and its version, period/scope/dimensions, source evidence, formula version, result precision, applicability assessment, limitations and withholding reason.

### 20.2 Dividend Payout Ratio (`dividendPayoutRatio`) — Supporting

**Formula:** `Eligible Dividend Distribution Magnitude ÷ Positive Net Income × 100`.

The numerator uses approved canonical `dividendsPaid`, limited to eligible cash dividend distributions to external equity holders, including noncontrolling interests where applicable. A positive economic distribution magnitude requires source evidence establishing economic direction and sign interpretation. Preserve the raw canonical observation and sign; no blanket ABS(), automatic reversal or assumed provider convention is permitted. Exclude stock dividends, share repurchases, declared-but-unpaid dividends, intragroup distributions eliminated on consolidation and other ineligible distributions.

Prefer a complete reported total. Generic and class-specific dividend observations may be combined only when issuer evidence establishes complete, compatible, mutually exclusive and non-overlapping coverage. Never add a generic total to class-specific components already included in it. If completeness, overlap, economic direction or reconciliation is unresolved, withhold rather than estimate or construct the numerator.

The denominator uses approved `netIncome`: complete consolidated net income including NCI where consolidation applies. Parent-attributable/common-shareholder income is not a substitute. Both operands must match issuer, reporting scope, annual fiscal period, accounting basis, currency/units and compatible complete-operations/discontinued-operations presentation. Annual-only; quarterly, YTD, TTM and annualized ratios are excluded. Positive net income is required. Explicitly evidenced zero eligible dividends may produce 0%; missing dividend evidence is not zero. Zero or negative net income makes the conventional ratio unavailable. Preserve results above 100% without capping or normalization.

Retain both operand revisions, raw values/signs, evidence-supported distribution magnitude, component identities and non-overlap/aggregation lineage, scope, period, operations basis, currency/units, formula version, precision, diagnostics and withholding reasons.

### 20.3 Capital Expenditure to Revenue (`capitalExpenditureToRevenue`) — Supporting

**Formula:** `Eligible Capital Expenditure Magnitude ÷ Canonical Revenue × 100`.

The numerator uses approved `capitalExpenditure`: gross consolidated cash expenditure for PP&E. Include identifiable PP&E cash purchases. Exclude bundled asset acquisitions unless the PP&E cash portion is reliably established; business combinations; intangibles, goodwill, acquired or internally developed software; noncash PP&E additions, including noncash lease additions; lease payments; and PP&E disposal proceeds. Disposal proceeds are not netted against gross CapEx. Prefer a complete reported total; components may be combined only when complete, eligible, compatible and mutually exclusive, with no double counting of a total and its components.

A positive spending magnitude requires evidence of economic direction. Preserve the original reported value and sign; do not use blanket ABS(), infer direction from typography or apply automatic reversal. Any sign transformation must be permitted by the existing canonical CapEx policy, supported by issuer/source evidence, and explicit, traceable and versioned. An unresolved sign or incomplete numerator makes the ratio unavailable.

The denominator uses approved `revenue`: the issuer's reported consolidated top-line under its applicable accounting framework and business model, excluding amounts separately presented that are not revenue. Preserve distinct presentations such as net sales and total revenues; do not combine alternatives or assume they are interchangeable. Ordinary bank and insurer revenue is not excluded solely by industry. Require a positive eligible Revenue denominator.

Annual and standalone-quarter results are eligible only when both operands independently qualify and have exact matching issuer, consolidated scope, period boundaries/duration, operations presentation, accounting basis, currency and units. A standalone-quarter CapEx amount may be directly reported or derived only under the already-approved CapEx period-derivation policy; Revenue must independently qualify for that same standalone quarter and exact boundaries. This ratio creates no new derivation authority. Do not mix YTD and standalone quarters, combine different YTD durations, annualize, calculate TTM or manufacture periods. Explicitly evidenced zero CapEx may produce zero; missing is never zero. Preserve high results uncapped.

Preserve both operand revisions, original values/signs, authorized transformation or existing-policy derivation lineage, source evidence, scope, periods, operations basis, currency/units, formula version, precision, completeness and withholding reasons.

### 20.4 Stock-Based Compensation to Revenue (`stockBasedCompensationToRevenue`) — Supporting

**Formula:** `Eligible Stock-Based Compensation Expense ÷ Canonical Revenue × 100`.

The numerator uses only a complete eligible issuer-reported canonical `stockBasedCompensation` observation representing recognized share-based compensation expense for the reporting period. Do not construct the canonical total from functional, award-type, employee-group or other component disclosures. Award grants, grant-date/vesting/settlement/exercise values, shares issued or vested, diluted share counts, repurchases, non-GAAP measures and cash-flow adjustments that are not themselves the canonical recognized expense are not substitutes. A cash-flow-statement add-back or similar label does not by itself establish recognized compensation expense.

Preserve the raw source value and sign. No blanket ABS(), automatic sign reversal or assumed positive expense convention is permitted. A positive expense magnitude may be used only where the existing canonical operand policy and explicit issuer/source evidence support that interpretation and any transformation is identified, versioned and auditable. A negative value, reversal/credit or ambiguous direction must not be turned into positive expense merely to calculate the ratio. Missing, partial or noncanonical evidence is not zero and cannot be aggregated into a canonical total under this ratio.

The denominator uses approved `revenue` and its complete consolidated top-line definition. Distinct net-sales and total-revenue presentations must not be combined or treated as interchangeable; banks and insurers are not excluded solely by industry. Require the same issuer, consolidated scope, exact period boundaries and duration, compatible continuing/discontinued-operation presentation, accounting framework, currency and units. Annual and standalone-quarter results are eligible only when both operands independently qualify for the same exact period. No YTD/quarter mixing, annualization, TTM or period manufacture. Positive Revenue is required; zero or negative Revenue makes the ratio unavailable. Explicitly evidenced zero recognized compensation expense may produce zero. Preserve high results uncapped.

Preserve the canonical numerator and Revenue observation/revision identities, raw values/signs, any already-authorized transformation provenance, issuer evidence, scope, period, operations basis, currency/units, formula version, calculation precision, diagnostics and withholding reasons.

### 20.5 Operating Cash Flow to Net Income (`operatingCashFlowToNetIncome`) — Supporting

**Formula:** `Operating Cash Flow to Net Income (%) = (Canonical Operating Cash Flow ÷ Canonical Net Income) × 100`.

The numerator uses approved canonical `operatingCashFlow`: the complete reported net cash provided by or used in operating activities on the issuer's complete consolidated basis, including discontinued-operation amounts when they form part of that reported total. A continuing-only or discontinued-only fact is not a substitute. The ratio does not create an issuer-level exception or expand the approved OCF scope; where the approved OCF policy does not establish an eligible complete consolidated observation, the ratio is unavailable.

The denominator uses approved canonical `netIncome`. Where consolidated statements are required or presented, use complete consolidated net income including NCI; parent-attributable/common-shareholder income and partial operation amounts are not substitutes. Any issuer-level exception must be independently permitted by the existing `netIncome` policy and cannot relax the complete consolidated OCF requirement. Both operands must match issuer, eligible scope, reporting framework, exact period boundaries and duration, continuing/discontinued-operation basis, currency, units/scale and material dimensions. Consolidated OCF cannot be paired with parent-only or partial net income.

Annual and standalone fiscal-quarter observations are eligible only when both operands independently qualify for the exact same period. Standalone-quarter OCF derivation, if any, inherits the existing approved OCF derivation policy and creates no Net Income derivation authority. No annual/quarter or YTD/quarter mixing, annualization, TTM or period manufacturing. Preserve both signed operands; this ratio authorizes no sign normalization or ABS().

Positive Net Income permits calculation. Zero Net Income makes the conventional ratio unavailable. Negative Net Income is withheld rather than presented as a conventional cash-conversion ratio. Negative OCF with positive Net Income is a valid signed negative result; explicitly evidenced zero OCF with positive Net Income is valid. Missing or ambiguous operands are never zero. Very small positive Net Income remains eligible, but requires a denominator-sensitivity diagnostic where source precision or earnings magnitude makes the result unstable; retain full precision and original operands, apply no universal cutoff or cap, and withhold only when precision or eligibility cannot support a defensible result.

This ratio is not by itself a measure of sustainable cash generation, free cash flow, distributable cash or earnings quality. Working capital, noncash items, taxes/interest classification, acquisitions/disposals, industry and accounting policy can materially affect it. Preserve both canonical source/revision identities, raw signed values, exact periods, scope, currency/units, dimensions, authorized OCF derivation lineage, formula/policy version, full-precision result, denominator sensitivity diagnostic, limitations and withholding reason.

## 21. Approved Batch 6 and catalog completeness reconciliation

**Status (2026-12-13):** The 15 Batch 6 metrics received final user semantic approval under Architect Revision 2 on 2026-12-12. The second independent Repository Engineer review found zero material blockers. The user separately authorized documentation-only updates to the three governing documents on 2026-12-13. Their full approved semantic record is section 47 of `docs/financial-metric-catalog-decisions.md`; this section reconciles the proposal catalog entries and does not reopen their definitions.

| Batch 6 metric | Canonical key | Existing catalog priority | Semantic status |
|---|---|---|---|
| Selling, General and Administrative Expense | `sellingGeneralAdministrative` | Optional | Approved |
| Research and Development Expense | `researchAndDevelopment` | Recommended | Approved |
| Weighted Average Shares | `weightedAverageShares` | Recommended | Approved |
| Investing Cash Flow | `investingCashFlow` | Optional | Approved |
| Financing Cash Flow | `financingCashFlow` | Optional | Approved |
| Dividends Paid | `dividendsPaid` | Recommended | Approved |
| Dividends Per Share | `dividendsPerShare` | Optional | Approved |
| Share Repurchases | `shareRepurchases` | Recommended | Approved |
| Stock-Based Compensation | `stockBasedCompensation` | Recommended | Approved |
| Total Assets | `totalAssets` | Recommended | Approved |
| Total Liabilities | `totalLiabilities` | Recommended | Approved |
| Total Equity | `totalEquity` | Recommended | Approved |
| Goodwill | `goodwill` | Optional | Approved |
| Intangible Assets | `intangibleAssets` | Optional | Approved |
| Shares Outstanding | `sharesOutstanding` | Essential | Approved |

**Accepted Dividends Per Share clarification:** Preserve denomination currency and specific share/instrument basis. Issuer-share amounts are not presumed equivalent to depositary-receipt or other exchange-traded-instrument amounts. Equivalence/conversion requires explicit issuer-supported evidence; do not infer missing currency or instrument basis.

### 21.1 Previously approved metrics restored to the derived catalog table

| Metric | Canonical key | Approved semantic classification | Governing decision |
|---|---|---|---|
| Free Cash Flow Growth | `freeCashFlowGrowth` | Core | Decision record §35 |
| Gross Profit Growth | `grossProfitGrowth` | Supporting | Decision record §38.1 |
| Operating Income Growth | `operatingIncomeGrowth` | Supporting | Decision record §38.2 |
| EBITDA Growth | `ebitdaGrowth` | Supporting | Decision record §38.3 |
| Cash Ratio | `cashRatio` | Supporting | Decision record §40.3 |
| Asset Turnover | `assetTurnover` | Core | Decision record §41.1 |
| Return on Capital Employed | `returnOnCapitalEmployed` | Supporting | Decision record §41.2 |
| NOPAT Change-to-Invested Capital Change Ratio | `nopatChangeToInvestedCapitalChange` | Supporting | Decision record §41.3 |
| Reinvestment Rate | `reinvestmentRate` | Supporting | Decision record §44 |

These entries were already semantically approved. Their addition to the main derived catalog table is a catalog-completeness correction, not a new approval or change to their formulas, classifications, limitations or operand policies.

### 21.2 Batch 7 proposal-table reconciliation

The five Batch 7 derived-metric rows in section 5 have been reconciled to the final approved definitions in section 20 and decision record section 46. In particular, the table now reflects annual-only Dividend Payout Ratio; signed, complete consolidated OCF/Net Income compatibility; the Interest Coverage numerator/denominator identity test; CapEx's inherited PP&E cash-spend boundaries; and complete P&L-recognized Stock-Based Compensation rather than cash-flow add-backs.

**Catalog-wide boundary:** Approved semantic definitions and classifications do not authorize mappings, calculations, resolver behavior, normalization/observation selection, tests, schema/database changes, ingestion, scoring, valuation, application implementation or financial production use. Deferred WACC, conditional EVA and ROIC–WACC Spread, component concepts `operatingCurrentAssets` and `operatingCurrentLiabilities`, future candidate `netIncomeAttributableToParent`, and optional proposals `leaseInclusiveTotalDebt` and `leaseInclusiveNetDebt` retain their existing separate statuses.
