# SPDE — Project Status and Master Reference

**Project:** Strategic Portfolio Decision Engine (SPDE)  
**Status date:** December 11, 2026
**Project type:** Standalone investment analysis and portfolio decision-support application

## Catalog governance status terminology

For catalog and project-status reporting, keep these states distinct:

- **Semantically approved:** The user has approved the metric methodology. This records a methodology decision only.
- **Documentation complete:** Separately authorized documentation changes have been committed and verified against the repository. Semantic approval alone does not establish this state.
- **Implementation authorized:** A separate, explicit permission to implement specified mappings, calculations, code, tests, schema/database changes or other operational work. Neither semantic approval nor documentation completion implies this authorization.
- **Deferred / Conditional:** Preserve the specific dependency or reason recorded for the metric; neither status is equivalent to semantic approval.

A metric may therefore be semantically approved and documentation complete while implementation remains unauthorized. Batch tables that use a semantic-status column report methodology approval, not implementation permission or documentation completion unless they explicitly say so.

---

# 1. Project objectives

SPDE is designed to evaluate stocks and ETFs using a consistent, repeatable investment decision methodology.

The system combines:

- Fundamental and quantitative analysis.
- Technical analysis.
- Qualitative business analysis.
- Forecast and expectations analysis.
- News and developments analysis.
- Valuation and growth assessment.
- Portfolio allocation and diversification rules.
- Instrument identity and authorization controls.

The primary investment objective is a balanced growth/value approach.

The engine must consider both growth potential and valuation. High growth alone is not sufficient to justify an investment.

The final investment actions are:

- BUY
- SELL

There is no ROTATE action. ADD and TRIM are also excluded as separate actions.

SPDE is a decision-support system, not an automated trading system. It must not execute trades or automatically make final investment decisions.

# 2. Authoritative investment universe

Only stocks and ETFs explicitly authorized by the user are eligible for portfolio assessment and investment decisions.

The user will provide:

1. Portfolio snapshots.
2. Authorized stock baskets.
3. Authorized ETF baskets.

These supplied snapshots and baskets are authoritative, including their dates and account information.

Older holdings and watchlists must not be treated as the current portfolio or eligible universe unless reconfirmed.

External research can discover opportunities outside the authorized universe, including:

- Competitors.
- Suppliers.
- Customers.
- New technologies.
- Research and development.
- Emerging industry developments.
- Potential investment opportunities.

However, discovery never automatically authorizes an investment or adds it to an eligible basket.

# 3. Portfolio accounts and snapshots

The normal workflow assumes one account per portfolio snapshot.

Supported account types include:

- TFSA.
- RRSP.

Do not design normal workflows around multi-account aggregation unless explicitly requested later.

Portfolio snapshots provide information about current positions and allocations. They do not grant instrument authorization or basket membership.

The engine must distinguish:

- Current holdings.
- Authorized investment universe.
- Watchlist or discovery candidates.
- Historical portfolio snapshots.

# 4. Portfolio allocation methodology

## 4.1 Global allocation

The global portfolio allocation options are:

- 50% Technology / 50% Other Sectors.
- 60% Technology / 40% Other Sectors.

The 60/40 structure allows excess allocation within the defined rules.

The hard global ceiling is 75/25.

The system must not exceed this ceiling.

## 4.2 Excess allocation rule

Excess allocation is permitted only under the 60/40 structure.

- Maximum excess: 30%.
- Excess is applied at the basket level.
- Distribute excess equally among eligible holdings that can accept it.
- Underlying maximum allocation limits increase by 30% when this rule applies.

Do not apply excess allocation indiscriminately to every holding.

## 4.3 Technology allocation

Technology is divided into:

- Hardware.
- Software.

Hardware and Software are allocated equally within Technology.

Software is further divided equally between:

- Software ETFs.
- Software stocks.

At a 50% Technology allocation, the structure is:

| Basket | Portfolio allocation |
|---|---:|
| Hardware | 25% |
| Software | 25% |
| Software ETFs | 12.5% |
| Software stocks | 12.5% |

Software ETF allocation rules:

- Minimum: 5%.
- Maximum: 7.5%.

Software stock allocation rules:

- Minimum: 1.25%.
- Maximum: 5%.

## 4.4 Other sectors

At a 50% Other Sectors allocation, the structure is:

### Critical Infrastructure — 35%

| Category | Allocation |
|---|---:|
| Energy ETF | 5% |
| Energy stocks | 5% |
| Industrial ETF | 7.5% |
| Industrial stocks | 7.5% |
| Utilities ETF | 5% |
| Utilities stocks | 5% |

### All-around sectors ETF — 7.5%

### Defensive and Financial Core — 7.5%

This includes:

- Financials.
- Healthcare.
- Consumer staples.

Each category has:

- ETF allocation: 1.25%.
- Stock allocation: 1.25%.

Defensive and Financial Core limits:

- Stock minimum: 1.25%.
- Stock maximum: 5%.
- ETF minimum: 1.25%.
- ETF maximum: 7.5%.

The allocation engine must enforce the structure and identify allocation conflicts rather than silently exceeding limits.

# 5. Investment decision workflow

## 5.1 Initial screening

The initial screening stage evaluates eligible investments before conducting deeper analysis.

An investment must demonstrate:

1. A credible growth prospect.
2. A credible valuation case.

An investment should not advance solely because it has strong momentum or high projected growth.

The system should prioritize opportunities with a reasonable relationship between expected growth and valuation.

## 5.2 Deep assessment

Investments that pass the initial screen proceed to deeper analysis.

The engine evaluates separate category scores and their supporting data.

The system must not merge all categories into one overall score.

## 5.3 BUY guardrails

A BUY recommendation requires all the following minimum category scores:

| Category | Minimum score |
|---|---:|
| Fundamental & Quantitative | 60 |
| Qualitative | 50 |
| Forecast & Expectations | 50 |

Meeting the thresholds does not automatically generate a BUY.

The user retains final decision authority.

## 5.4 SELL evaluation

A SELL evaluation is triggered when any of the following category scores falls below 40:

- Fundamental & Quantitative.
- Qualitative.
- Forecast & Expectations.

A score below 40 triggers a review, not an automatic SELL.

The system must evaluate the underlying reasons and evidence before presenting a recommendation.

# 6. Scoring methodology

## 6.1 Score categories

Maintain five separate assessment categories:

1. Fundamental & Quantitative.
2. Technical.
3. Qualitative.
4. Forecast & Expectations.
5. News.

Do not create a single combined score that hides weaknesses in individual categories.

Each category should display:

- Raw score.
- Confidence-adjusted score.
- Data coverage percentage.
- Confidence level.
- Relevant evidence.
- Missing data and limitations.

## 6.2 Score interpretation

| Score | Classification |
|---|---|
| 0–19 | Extremely Weak |
| 20–39 | Weak |
| 40–59 | Moderate |
| 60–79 | Strong |
| 80–100 | Exceptional |

## 6.3 Fundamental & Quantitative weights

| Criterion | Weight |
|---|---:|
| Revenue | 17 |
| Earnings | 17 |
| Cash Flow | 17 |
| Valuation | 17 |
| Debt | 12 |
| Capital Efficiency | 10 |
| Shareholder | 6 |
| Dividends | 4 |
| **Total** | **100** |

## 6.4 Technical weights

| Criterion | Weight |
|---|---:|
| Price | 25 |
| Relative Strength | 20 |
| Momentum | 15 |
| Trend | 15 |
| Volume | 15 |
| Volatility | 10 |
| **Total** | **100** |

## 6.5 Qualitative weights

| Criterion | Weight |
|---|---:|
| Competitive Moat | 25 |
| Revenue Quality | 20 |
| Management | 20 |
| Product and Innovation | 15 |
| Industry Positioning | 20 |
| **Total** | **100** |

## 6.6 Forecast & Expectations

Forecast & Expectations is an independent assessment category.

It must evaluate the quality and credibility of future business expectations, including:

- Expected revenue growth.
- Expected earnings growth.
- Expected cash flow development.
- Forward guidance.
- Analyst expectations where available.
- Estimate revisions.
- Risks to future expectations.
- The relationship between expected performance and current valuation.

The category must distinguish credible expectations from speculative projections.

Do not invent detailed weights or thresholds beyond the approved methodology. Any additional weighting framework must be documented and approved.

## 6.7 News scoring

Each news item receives three equally weighted scores:

| Component | Weight |
|---|---:|
| Relevance | 1/3 |
| Financial impact | 1/3 |
| Expectations / surprise | 1/3 |

News urgency classifications:

- Critical.
- High.
- Moderate.
- Low.

News analysis should include relevant developments involving:

- The company.
- Competitors.
- Suppliers.
- Customers.
- Industry developments.
- New technologies and research, including pre-commercial developments.
- ETF composition changes where relevant.

Both positive and negative developments matter.

News alerts should be suitable for daily monitoring when the user requests it.

# 7. Data coverage and confidence

## 7.1 Missing data policy

There is no fixed minimum data-coverage percentage that blocks category scoring.

When applicable data is unavailable or unreliable:

1. Exclude the unavailable criterion.
2. Redistribute its weight proportionally among the remaining scorable criteria within the same category.
3. Calculate the category score using the adjusted weights.
4. Display coverage percentage.
5. Disclose missing information.
6. Display the confidence level and adjusted score.

Never treat missing data as zero.

Never fabricate financial figures or scores.

Data coverage is informational, not a hard scoring gate.

## 7.2 Confidence factors

| Confidence level | Factor |
|---|---:|
| Very High | 1.00 |
| High | 0.90 |
| Moderate | 0.75 |
| Low | 0.60 |

Confidence-adjusted score formula:

Adjusted Score = 50 + (Raw Score - 50) × Confidence Factor

This shrinks uncertain scores toward neutral 50 rather than multiplying the score directly.

The raw score must always remain visible.

## 7.3 Financial history requirements

Target financial history:

- Five complete fiscal years of annual data.
- Up to 20 quarters of quarterly data.

Minimum acceptable history:

- Three years.
- Four years is also acceptable.

When fewer than three years are available:

- Do not fabricate missing history.
- Do not treat missing periods as zero.
- Exclude unavailable historical criteria.
- Redistribute weights within the same category.
- Disclose limitations and reduced confidence.

Use annual data to assess long-term trends.

Use quarterly data to assess recent momentum and changes in business performance.

# 8. Valuation methodology

The valuation framework must balance growth and valuation.

The preferred initial approach includes:

- A five-year discounted cash flow model.
- Historical growth.
- Expected future growth.
- A blended growth assumption based on historical and future growth.
- Free cash flow defined as operating cash flow minus capital expenditures.

Previously established working assumptions:

- WACC: 11% or 11.78%, depending on the assessment.
- Terminal growth: normally 3%.

These are working assumptions, not universal fixed values. The engine should disclose the assumptions used and avoid presenting them as precise facts.

## 8.1 Growth and valuation relationship

Higher credible growth can justify a higher valuation.

However, a high-growth company can still be overvalued.

A rough reasonableness rule previously established:

- PE or P/FCF around 2.3 times the growth rate can be used as an initial valuation reference.

This is a screening heuristic, not a universal valuation law.

## 8.2 PEG scoring reference

Previously established PEG scoring reference:

| PEG | Score |
|---|---:|
| 0 | 50 |
| 1 | 75 |
| 2 | 100 |

Preserve this scale when implementing the agreed scoring methodology.

# 9. Technical analysis

Technical analysis should evaluate:

- Price.
- Relative strength.
- Momentum.
- Trend.
- Volume.
- Volatility.

Indicators and tools may include:

- RSI.
- MACD.
- Relative strength.
- JdK RS-Ratio.
- Trend and recovery analysis.

Technical analysis should help identify:

- Improving momentum.
- Weakening momentum.
- Recovery from a decline.
- Relative performance versus relevant benchmarks.
- Potentially excessive volatility.

Technical analysis must remain a separate category and must not override fundamental or valuation weaknesses.

# 10. Instrument identity and currency

Instrument identity must be verified before a basket membership can be authorized.

Relevant identity fields include:

- Symbol.
- Exchange.
- Currency.
- Share class.
- Instrument type.
- CDR status.

## 10.1 Canadian market imports

For TD CSV imports:

- Market `CA` provisionally maps to exchange `TSX`.
- This is an initial assumption and must remain reviewable and correctable.
- Do not block an import solely because the exact exchange is not known.

## 10.2 CDR handling

CDR classification is a separate instrument identity and share-class check.

Do not infer CDR status from the market field `CA` alone.

CDRs are CAD-denominated instruments and must be distinguished from their underlying US-listed common shares.

Specific established example:

- `CBRS` refers to the TSX-listed CIBC CDR for Cerebras Systems.
- It is a CAD-denominated, currency-hedged instrument.
- It is not the NASDAQ USD common share.

Preserve this distinction.

## 10.3 Currency and share classes

Do not treat instruments with the same underlying company as interchangeable when they differ in:

- Exchange.
- Currency.
- Share class.
- CDR status.
- Instrument type.

The instrument identity review must establish exactly which security the user is authorizing.

# 11. Basket import, review, and activation

## 11.1 Import workflow

The system supports basket import into a DRAFT basket.

Imported memberships must start with:

`isAuthorized = false`

Importing a portfolio snapshot must never authorize basket membership.

Instrument creation or matching does not imply authorization.

## 11.2 Membership approval

Every membership requires explicit approval following review of:

- Symbol.
- Exchange.
- Currency.
- Share class.
- Instrument type.
- CDR status.

Approval must not be inferred from imported data or a default value.

Never use `isAuthorized ?? true`.

## 11.3 Basket validation

Before activation, validate:

- All memberships are explicitly authorized.
- Instruments are active.
- Exchange and currency are present.
- CDRs have CAD currency.
- CDR share-class information is present.
- Instrument type matches the basket type.
- Allocation limits are valid.

Validation failures must explain what needs to be corrected.

## 11.4 Basket activation

Only DRAFT baskets can be activated.

Activation must:

- Run full basket validation.
- Use a database transaction.
- Archive the previous active version with the same basket name.
- Activate the new version.
- Preserve historical versions.

Do not bypass validation in legacy or alternative service paths.

## 11.5 Assessment authorization

Assessment services must require:

- An active basket version.
- An authorized membership.
- An active instrument.

A discovered instrument or portfolio holding without authorized basket membership must not become eligible for BUY/SELL assessment automatically.

## 11.6 Implementation history

The basket-review workflow was implemented in November 2026.

A migration was created to introduce the authorization workflow and supporting database protections.

The migration rebuild required special handling of existing SQLite triggers. The repaired migration was successfully applied to both the test and development databases.

A legacy basket importer and activation service were subsequently hardened:

- Legacy imports now delegate to the authoritative import engine.
- Legacy imports cannot automatically authorize memberships.
- Legacy activation delegates to full validation.
- Regression tests were added.

The user reported that the legacy hardening patch works and that the build and tests passed.

**Current database and test-runner clarification:** The Basket Review migration described above is part of the historical implementation record. It predates the current API test-runner arrangement and must not be interpreted as describing how current tests execute. The existing `apps/api/prisma/test.db` is retained as an existing database and is not used by the current API test runner. Current API tests create isolated temporary SQLite databases, apply migrations to those temporary databases, and remove only the directories they create. The later financial-normalization migration was validated against disposable SQLite databases and was not applied to the existing `test.db` or `dev.db`. The current contents and migration state of those persistent databases require separate read-only verification.

# 12. Repository architecture and runtime

## 12.1 Workspace

This is a pnpm workspace containing apps/* and packages/*. apps/api is a TypeScript ES module API; apps/web is the React 19/Vite frontend. The named packages/* folders, configuration/*, and database/* folders are currently placeholders without source files. The active Prisma schema and migrations are under apps/api/prisma.

Root scripts: pnpm dev starts API and web; pnpm build recursively builds workspace packages; pnpm test runs Vitest at the workspace root; pnpm typecheck recursively typechecks. The API package has its own database-aware test command. The web package has build, lint, and preview scripts, but no test script.

## 12.2 API and database

API stack: Fastify, TypeScript, Prisma 7, SQLite through better-sqlite3 and Prisma's adapter, Zod, and Vitest. Server listens on 127.0.0.1:3000 and allows the web origin http://localhost:5173.

Main areas: apps/api/src/routes (assessment, basket, currency review, portfolio, SEC import); apps/api/src/engine (basket rules, scoring, assessment guardrails, currency checks, instrument import); apps/api/src/providers/sec (SEC company/fact retrieval, quarter normalization, persistence); apps/api/src/services (legacy basket adapters); apps/api/prisma (schema and migrations).

Prisma configuration is apps/api/prisma.config.ts. apps/api/.env defaults DATABASE_URL to file:./dev.db. Run Prisma commands from apps/api using pnpm exec prisma. Avoid direct migration commands when the safety wrapper applies.

| Path | Intended use |
|---|---|
| apps/api/dev.db | Persistent development database; Prisma default |
| apps/api/prisma/test.db | Existing database; not used by the API test runner |
| apps/api/dev copy.db, apps/api/prisma/test copy.db, timestamped and named .bak files | Existing copies/backups; not assumed disposable |

Run database scripts from apps/api. The wrapper requires explicit --target dev or --target test for status, verify, and backup. Status/verification open the selected DB read-only. Migration is restricted to dev and creates a timestamped backup first.

    pnpm db:status -- --target dev
    pnpm db:status -- --target test
    pnpm db:verify -- --target dev
    pnpm db:verify -- --target test
    pnpm db:backup -- --target dev
    pnpm db:migrate -- --target dev

Migration changes dev.db; run only when intentionally applying a development migration. Never migrate test.db. The API test runner creates a unique SQLite database under the operating-system temporary directory, applies migrations there, runs API tests against it, and removes only the directory it created. It overrides any ambient DATABASE_URL. Direct API Vitest invocation is rejected unless runner-owned database markers are present. Do not bypass these protections casually.

## 12.3 Current web surface

The React app includes portfolio snapshots and a Basket Review interface. The basket workflow lists all versions, shows membership identity and validation details, supports explicit individual approval on drafts, creates a new draft from an active or archived version through the import API, removes memberships from drafts only, and activates only server-validated drafts. Assessment scorecards, allocation dashboards, and the complete decision/reporting workflow remain absent.

# 13. Source-verified implementation status

Audit date: November 30, 2026. This is a source inspection, not a claim that every live workflow was exercised.

## 13.1 Implemented

### Basket API

- Import creates a DRAFT basket version and always stores isAuthorized=false for new memberships. Currency resolution uses explicit currency or supported exchange rules; instruments are matched or created.
- API provides import, identity approval, validation, and activation endpoints.
- Approval is limited to DRAFT and requires symbol, exchange, currency, share class, instrument type, and CDR status to match the stored instrument.
- Validation checks authorization, active instrument, basket/type match, required identity, CDR CAD/share class, and paired allocation min/max within 0–100.
- Activation is transactional, only accepts DRAFT, runs full validation, archives previous ACTIVE versions of the same name, and activates the new version.
- The legacy import/activation adapter delegates to authoritative services and discards legacy authorization input.
- SQLite migrations protect active basket versions and identity references. Tests cover explicit approval, validation, activation, version archival, route behavior, and legacy bypass rejection.
- Assessment requires an active instrument with authorized membership in the selected ACTIVE basket.

Limit: the UI copies recorded values to create a draft, approval requires separate explicit confirmation for each membership, and draft membership removal deletes that membership record while preserving the basket version and instrument. Allocation validation covers membership min/max only; it does not enforce the full portfolio allocation methodology.

### Portfolio snapshots and TD CSV

- API creates and retrieves snapshots, validates TFSA/RRSP classification, positions, identity, cash, and duplicates, and compares two snapshots of the same classified account type. Comparison reports added, removed, unchanged positions and quantity/value/weight changes.
- Snapshot import can create or match instrument master entries. It does not create basket memberships or authorize instruments.
- Web UI supports manual entry and TD CSV parsing, preview, field correction, warnings, import, and snapshot display. Invalid/skipped CSV rows block import.
- TD market CA maps provisionally to TSX/CAD. US maps to a provisional US exchange identifier/USD, not verified NYSE/NASDAQ. CDR and ETF detection from description is provisional. A separate currency-review API identifies inconsistencies.
- Historical comparison exists, but old snapshots remain historical and do not define current holdings.

### Scoring and assessment

- Seed data defines five independent categories and weights: Fundamental & Quantitative; Market & Technical; Qualitative; News & Developments; Forecast & Expectations. Some older requirement tables abbreviate these as Technical and News; preserve current source labels in API/database work and clarify the naming difference rather than silently renaming.
- Scoring accepts criterion evidence supplied by the caller, excludes missing/unreliable criteria, redistributes weight among scorable criteria, reports coverage, and applies confidence shrinkage toward neutral 50.
- Assessment stores category scores/evidence and calculates BUY guardrail and SELL review statuses from confidence-adjusted category scores. PASS does not set a BUY decision; decision remains null. SELL is review only.
- Assessment verifies active, authorized basket membership first.

Limit: arithmetic and criterion metadata exist, but callers supply scores/evidence. Automated fundamental, technical, qualitative, forecast, and news scoring pipelines and a user-facing assessment UI are absent. No merged overall score is produced.

### SEC financial observations

- SEC import supports active USD stocks on supported US exchanges; excludes ETFs, CDRs, and non-USD securities; defaults to five years and accepts 1–20.
- Ticker lookup rejects ambiguous SEC ticker matches. Company Facts reads configured us-gaap and ifrs-full tags, preserves reported values/provenance, reports unavailable metrics, and persists immutable, content-fingerprinted observation versions idempotently.
- Issuer-level normalized metrics are stored separately from raw observations and instruments. The pipeline normalizes annual, standalone-quarter, and instant facts, and derives supported additive standalone quarters from compatible cumulative observations while preserving every source link.
- Normalization has deterministic revision selection and authoritative reconciliation. Incomplete imports do not withdraw existing selections; authoritative invalidation retains revisions and provenance while updating explicit selection status/reason.

Limits: SEC Company Facts coverage is restricted to supported taxonomies/tags and does not expose every filing context. Currency/unit conversion and assessment integration are absent. EBITDA, free cash flow, and total debt remain unavailable rather than being calculated or aggregated. Automated DCF, PE/P/FCF/PEG, technical indicators, news, and forecast acquisition are absent.

EBITDA (`ebitda`) semantic policy is approved (2026-12-07): Canonical EBITDA is an issuer-reported, sufficiently evidenced, unadjusted measure before interest, income taxes, depreciation and amortization, without additional discretionary or normalization adjustments. The reported issuer value is canonical; reconciliation establishes identity and eligibility only and does not authorize calculation or reconstruction. Eligibility requires issuer evidence of composition, interest/financing and tax treatment, qualifying D&A, complete reporting scope (including applicable continuing/discontinued operations), period and provenance. Adjusted/Normalized EBITDA, EBITDAR and segment-only measures are not canonical; “Core EBITDA” qualifies only if evidenced as unadjusted. Capitalized D&A not recognized in the underlying earnings measure is not an eligible add-back; cash-flow D&A is not automatically equivalent; depletion is not automatically included. Preserve NCI attribution and reported signs/precision/currency/units/periods; no independent adjustments, reconstruction, investee gross-up or substitution from separately approved metrics. TTM and standalone-quarter derivation, mappings, parsers/resolvers, normalization, selection, calculations, schema/database, scoring, valuation and implementation remain deferred. Approval provenance: the Architect's proposal was independently reviewed by the Repository Engineer, Findings A–I were resolved, and the user granted final semantic approval and authorized this documentation-only update. This is semantic approval only; no source mappings or implementation are authorized.

Operating Income semantic policy is approved: Operating Income (`operatingIncome`) represents the issuer's consolidated operating profit or loss for a reporting period, according to its applicable accounting framework and evidenced business-model presentation. It may be accepted from an eligible reported subtotal when filing evidence establishes its economic meaning, scope, period, currency, unit, accounting framework and provenance. It may be derived as Gross Profit minus Operating Expenses only when both operands are complete and compatible and the issuer's presentation establishes that this calculation fully represents the operating result. Other intervening operating income or expense items must not be ignored. Reported and derived revisions remain distinct and immutable; neither automatically supersedes the other. For conventional non-financial businesses, financing interest is generally outside Operating Income, and issuer-specific filing evidence must establish the treatment. For financial institutions, interest may be part of ordinary operations, and issuer-specific evidence is required. Initial scope is consolidated only; segment-level Operating Income is deferred. Complete consolidated presentations may retain or exclude discontinued-operation amounts when equivalent scope is established; parent-only facts never qualify as consolidated. TTM Operating Income remains a DURATION amount; no instant Operating Income metric is introduced. This is a semantic approval only — no source mappings, parser, calculation implementation, or schema changes are authorized.

Interest Expense semantic policy is approved: `interestExpense` represents interest expense recognized by the issuer for the reporting period, as established by its applicable accounting framework and complete consolidated financial reporting presentation. It includes interest costs that the issuer identifies and presents as interest expense, subject to verified scope, accounting treatment, period, currency, unit and provenance. The issuer's evidenced accounting presentation controls eligibility; a tag name or list of predetermined financing instruments does not by itself establish eligibility. Canonical `interestExpense` is gross interest expense — no automatic netting of interest income. A reported net-interest figure is not interchangeable with gross interest expense. Cash interest paid is a distinct measure and not a proxy for interest expense. Lease interest is not automatically included or excluded; filing evidence is required. Capitalized interest is not included in current-period expense solely because it was incurred. Initial scope is consolidated only; segment-level Interest Expense is deferred. Reported-only: no derivation from other metrics is approved. TTM Interest Expense remains a DURATION amount; no instant version is introduced. This is a semantic approval only — no source mappings, parser, calculation implementation, or schema changes are authorized.

Depreciation and Amortization semantic policy is approved (2026-12-07): `depreciationAndAmortization` represents the complete qualifying depreciation, amortization and depletion expense actually recognized in P&L during the reporting period under the applicable accounting framework. It includes qualifying tangible-asset and right-of-use depreciation, intangible amortization, goodwill amortization only where permitted and recognized, and identifiable natural-resource depletion. Capitalized D&A is excluded until subsequently recognized in P&L, including manufacturing depreciation held in inventory until related inventory cost is expensed. Complete eligible P&L scope includes continuing and discontinued operations where both form part of the complete presentation. Use complete consolidated reporting where required/presented; no parent-only, segment-only or partial substitution and no equity-accounted investee D&A gross-up. Functional aggregation requires issuer evidence of P&L recognition, completeness, non-overlap and compatible period, scope, composition, currency, unit and signs. Impairment and reversals are excluded; inseparable combined D&A/impairment is not canonical. Cash-flow add-backs are supporting evidence only and cannot independently establish the P&L amount. Reported-only; preserve duration periods, signs, precision, currency, unit, scale, functional and asset composition, recognition location and provenance. Functional reclassification or qualifying asset-mix changes alone do not change aggregate identity when the complete P&L measure remains equivalent. Standalone-quarter derivation, TTM, mappings, parsers/resolvers, normalization, ingestion, schema/database, EBITDA calculations/selection, scoring, valuation and implementation remain deferred. Approval provenance: On 2026-12-07, the Architect submitted the revised proposal incorporating Findings A–H; the Repository Engineer's second independent review found no remaining substantive blockers; the user granted final semantic approval and authorized the documentation-only update. This is semantic approval only — no source mappings, parser, calculation implementation, schema or database changes are authorized.

Pretax Income semantic policy is approved (2026-12-06): `pretaxIncome` is the issuer-reported profit or loss before income taxes for a reporting period under its applicable accounting framework and complete consolidated financial reporting presentation. The complete consolidated result includes continuing and discontinued operations when both are included in that result. A complete consolidated subtotal is required; parent-only and segment-only amounts are ineligible. Continuing-only and discontinued-only amounts are not interchangeable with the complete metric. Separate components may be combined only when issuer evidence establishes compatible reporting scope, periods, accounting basis and composition, and their relationship to the complete consolidated result. NCI is not an adjustment. A note-disclosed amount qualifies only when evidence establishes the same pretax economic measure, reporting period, complete consolidated scope and accounting presentation; a similar label or matching number alone is insufficient. The metric is reported-only: no estimation, reconstruction, allocation or derivation from other metrics is permitted. It is duration-based; preserve annual, issuer-reported standalone-quarter and YTD observations as reported, and never treat YTD as a standalone quarter. Standalone-quarter derivation and TTM calculation remain deferred and require separate proposals and approval. `pretaxIncome` is distinct from `operatingIncome`; do not reconstruct it from Operating Income and Interest Expense. Preserve reported sign, precision, currency, unit and scaling; no blanket absolute-value treatment, implicit scaling, sign conversion or FX conversion. Approval provenance: On 2026-12-06, the user submitted the consolidated `pretaxIncome` semantic definition for final approval. The Repository Engineer explicitly approved the definition in the conversation. The user subsequently authorized the documentation-only update, which the Repository Engineer completed. This approval applies only to the semantic policy and does not authorize source mappings, normalization, implementation or downstream calculations. This is semantic approval only. Source-provider/XBRL mappings, source selection, normalization, parser/resolver, code, schema, database, scoring, valuation and downstream ratio/calculation eligibility are not approved by this definition.

### Schema and migrations

Prisma schema includes instruments, issuer/provider identities, basket versions/memberships, portfolio snapshots/positions, assessments/category scores/criteria, immutable raw financial observation versions, normalized financial periods/metrics/revisions/source links, the provider-independent metric catalog, legacy FinancialRecord compatibility, forecasts, valuation analyses, and news/evaluations. Migration history includes initial schema, news significance, active-basket protections, financial observations, basket review, snapshot account/cash fields, and financial normalization. The financial normalization migration has been validated only against disposable SQLite databases; dev.db and the existing test.db were not migrated.

## 13.2 Not yet implemented as automated functionality

The following approved requirements remain roadmap items: complete global and sector allocation engine (including 50/50, 60/40, 75/25 ceiling, conditional excess, category floors/caps); financial-data adequacy/reporting workflow and integration with Fundamental & Quantitative assessment; automated fundamental calculations and valuation models; technical data/indicators; qualitative evidence workflow; forecast analysis; news collection/scoring/urgency; ETF-specific/composition analysis; screening, deep-assessment and reporting UI; portfolio allocation analysis and decision history.

# 14. Agreed methodology reference

Sections 1–11 above record established requirements, not proof that runtime implements each feature. Preserve allocation rules, category scoring, missing-data and confidence policy, financial history targets, valuation assumptions/heuristics, BUY/SELL guardrails, instrument identity, and authorization rules.

The agreed identity example CBRS is the TSX-listed CIBC CAD currency-hedged Cerebras CDR, not the NASDAQ USD common share. Source validates general CDR properties but does not hard-code CBRS identification.

Do not treat dated holdings CSVs, portfolio snapshots, copies, backups, or review notes as proof of current holdings or authorization. Use only user-confirmed snapshots and their as-of date. Snapshot import and external discovery never authorize a basket membership.

# 15. Commands and verification status

From repository root:

    pnpm build
    pnpm typecheck
    pnpm test

From repository root, pnpm test runs the API suite through scripts/run-tests.ts, then runs the web suite. The API runner creates a fresh SQLite database in the OS temporary directory, applies migrations, overrides any ambient DATABASE_URL, and removes only its own directory. Direct API Vitest invocation without the runner is rejected.

The financial data integrity stabilization verification is recorded in section 25.6. Earlier project history records a user report that Prisma generation, build, and tests passed after basket hardening; that remains historical rather than a fresh result.

# 16. Development roadmap

1. Basket review UI: list drafts/memberships, show identity and authorization status, permit explicit one-by-one approval, show validation errors, activate only valid drafts, and review archived versions. Use existing API and preserve the never-auto-authorize invariant.
2. Portfolio workflow: improve TD import review/reporting as needed; preserve date, account, source, and provisional identity warnings. Resolve unknown/ambiguous exchange data without granting basket authorization. Do not assume cross-account aggregation.
3. Instrument identity review for symbol, exchange, currency, share class, security type, and CDR status.
4. Financial data pipeline: improve SEC metric/tag coverage and data adequacy reporting; integrate normalized metrics with Fundamental & Quantitative assessment only under the approved methodology. Target five complete fiscal years and up to 20 quarters; honor the approved minimum-history and missing-data policy.
5. Implement calculation/evidence workflows for fundamentals, valuation, technical, qualitative, forecasts, and news; keep categories independent and expose evidence, coverage, confidence, and limitations.
6. Implement the agreed portfolio allocation model and conflict reporting with boundary tests.
7. Add screening, assessment scorecards, decision status, portfolio analysis, news monitoring, and historical comparison UI while leaving final decisions to the user.
8. Add focused and end-to-end tests using only uniquely created disposable databases through the API test runner; keep development and existing test database records untouched.

Target batches of about 20–25 securities where practical without skipping criteria or fabricating data. No paid AI API is assumed; keep deterministic core functionality independent of optional AI. Update this document when requirements are approved or implementation milestones are verified.



# 17. Source and history discrepancies to keep visible

- The earlier status called basket review the immediate next end-to-end task. Source already implements the basket review lifecycle in the API; the missing piece is the web review interface and end-to-end usability.
- The earlier roadmap described TD CSV portfolio import as future work. Source now includes a TD CSV preview/import UI and snapshot APIs, with provisional security identification that still requires review.
- The original November 30 audit described SEC acquisition and raw persistence as incomplete analysis pipeline work. Section 25.5 records the subsequent verified normalization milestone; scoring and valuation integration remain unimplemented.
- The old status records that a migration was applied to dev and test databases and that build/tests passed. Those are historical user-reported results; this audit inspected migration/source but did not rerun migrations, build, or tests.
- The approved methodology leaves detailed Forecast & Expectations weights unspecified unless separately approved. Current seed code assigns equal one-third weights to Analyst Forecast, Management Guidance, and SPDE Projection. Record this as a source implementation choice that needs methodology confirmation before treating it as approved policy.
- Approved shorthand categories include Technical and News; source/API labels are Market & Technical and News & Developments. Keep the labels consistent within an implementation and preserve the mapping in reports.
- Root pnpm test now delegates to the isolated API runner and then the web suite. Root pnpm typecheck delegates recursively, but neither apps/api nor apps/web currently declares a typecheck script. The root dev command filters @spde/web while apps/web's package name is web; verify the workspace filter before relying on root pnpm dev.

End of SPDE project reference — November 30, 2026

# 19. Basket Review frontend completion update

The web application now includes a Basket Review tab alongside Portfolio snapshots. It uses only the existing basket API: list versions, retrieve a version detail, explicitly approve one membership with the server's complete identity-confirmation payload, and activate a DRAFT version. The tab displays DRAFT, ACTIVE, and ARCHIVED versions; membership/authorization counts; every instrument identity field; authorization state; server validation errors; and server currency/identity review warnings.

Membership approval requires the user to open a confirmation dialog, inspect symbol, name, exchange, currency, share class, type, and explicit CDR status, then check a confirmation box before the approval request is enabled. The client never infers CDR status or authorizes a membership automatically. Activation remains disabled while the loaded server validation is invalid and still displays an itemized server response if validation changes before submission. Successful approval and activation refresh the selected detail and version list.

No API, database, schema, migration, or direct database write was added for this UI work. Frontend regression coverage tests basket statuses, identity detail, blocking errors versus warnings, complete explicit approval payloads, failed activation errors, and successful activation responses. The web build and frontend tests should be rerun with the package-local commands after later changes.


Earlier test and migration reports describe the database and test-runner arrangements at the time they were recorded. They must not be interpreted as describing the current API test runner or as proof of the present migration state of persistent databases. The current test-runner arrangement and financial-normalization migration boundary are defined in sections 12.2, 13.1 and 25.6. The historical database migration statements remain subject to separate database-specific verification.

# 18. Basket-review API completion update

The basket-review API now exposes GET /api/baskets for all versions (including archived versions) with membership and authorization counts, and GET /api/baskets/:id for version metadata, all memberships, full instrument identity, authorization state, validation failures, and currency review warnings. Existing import, validation, explicit membership approval, and activation endpoints remain in place. Activation still delegates to the authoritative validator; invalid basket activation returns the validator's detailed 409 response. Currency identity errors from the shared currency-review rules now block validation and activation. No schema or migration change was needed.

Regression coverage verifies version listing, archived-version visibility, membership identity detail, review warnings, explicit authorization state, activation rejection with useful error details, and missing-version responses. Verification on November 30, 2026: API TypeScript build passed, web production build passed, and API test suite passed (14 files, 101 tests). pnpm was unavailable in the shell, so the package-local TypeScript, Vite, and Vitest binaries were run directly; API tests used the existing Vitest setup targeting apps/api/prisma/test.db. The frontend basket-review screen was completed as recorded in section 19 and subsequent updates.

# 20. Create-draft-from-existing-basket update

The Basket Review interface now exposes **Create draft version** for an ACTIVE or ARCHIVED version. It chooses one greater than the highest version number listed for that basket name and sends the selected version's recorded membership identity and allocation metadata through the existing `POST /api/baskets/import` endpoint. The API import engine creates a DRAFT and explicitly sets every new membership to unauthorized. The UI then refreshes the version list and opens the newly created draft so each membership can be reviewed and approved individually.

The request copies the recorded CDR value as-is and does not infer CDR status from exchange or currency. If the importer cannot accept the preserved identity fields, it returns its normal server error; the client does not attempt to repair or authorize the membership. No API code, database schema, migration, or direct database writes were added.

Verification on November 30, 2026: web TypeScript build and Vite production build passed; focused frontend basket-review tests passed (2 files, 12 tests); API TypeScript build passed; API test suite passed (14 files, 101 tests) using the configured `apps/api/prisma/test.db`. Test execution used package-local binaries because pnpm is unavailable in the shell. A regression test confirms draft-import payload identity/allocation fields and absence of authorization, and a model test confirms next-version selection.

# 21. Draft membership removal update

To support safely correcting a test or mistaken membership during review, the API now provides `DELETE /api/baskets/:id/memberships/:membershipId`. It removes only the specified basket membership and only while its basket version is DRAFT; ACTIVE and ARCHIVED versions are protected. The basket version and shared instrument record remain in place. The web review card presents **Remove from draft** with an in-app confirmation dialog that names the instrument and version, then refreshes the detail and version counts. This action does not authorize a membership and can be used before or after explicit approval while the version remains a DRAFT.

The route has regression tests confirming membership removal preserves the draft version and prevents removal from an ACTIVE basket. Verification on November 30, 2026: API TypeScript build passed, all API tests passed (14 files, 103 tests), web TypeScript and production builds passed, and focused frontend tests passed (2 files, 13 tests). One earlier overlapped API test run timed out; the subsequent sequential full run passed. Tests used `apps/api/prisma/test.db`; no development database migration was made.

# 22. Draft removal confirmation usability fix

The remove action previously depended on the browser-native `window.confirm` prompt. It has been replaced with an accessible in-app confirmation dialog that explicitly identifies the ticker, basket name, and draft version; users must choose **Confirm removal** before the API request is sent. The action displays an error if the request fails and refreshes the basket list and detail after success. This makes the interaction visible in embedded browsers where native prompts may not appear.

Verification on November 30, 2026: web TypeScript build and Vite production build passed; focused basket-review tests passed (2 files, 13 tests). The API removal endpoint and its active-version protection were already covered by the full API suite (14 files, 103 tests). No database changes were made for this UI fix.

# 23. Draft removal CORS fix

The API CORS configuration now allows the `DELETE` method used by `DELETE /api/baskets/:id/memberships/:membershipId`. Browsers preflight this cross-origin request, and the prior CORS method list did not include `DELETE`, so the browser blocked the request before the draft-removal route could run. The allowed-method list now explicitly includes `DELETE` and the other standard API methods. The user confirmed draft removal worked after restarting the API with this change.

No database, schema, or migration changes were made. Automated verification was attempted against the isolated `apps/api/prisma/test.db`, but the focused test command did not return output or complete in this environment; record no fresh automated test pass for this fix.

---

# 24. Data acquisition strategy and provider principles

**Update date: December 3, 2026**

SPDE requires several independent data-acquisition pipelines to support its five assessment categories.

The acquisition architecture must remain separate from the scoring methodology. Data providers retrieve information; SPDE validates, standardizes, stores, and evaluates that information using its approved deterministic methodology.

## 24.1 General principles

- Prefer free and publicly accessible data sources.
- Do not assume that free website access permits automated collection or commercial reuse.
- Do not introduce paid APIs or subscriptions as mandatory dependencies.
- Do not make the core scoring engine dependent on AI.
- Do not use an AI API to calculate financial metrics, technical indicators, valuation, or category scores.
- Preserve original source information and data provenance.
- Store raw observations separately from normalized, analysis-ready data.
- Validate data before using it in an assessment.
- Missing data must remain missing, not be replaced with invented values.
- A provider's coverage must be tested against the actual authorized investment universe.
- Keep provider integrations replaceable so that changing a provider does not require rewriting SPDE's scoring methodology.

## 24.2 Separate issuer identity from instrument identity

The same underlying company may have several securities or listings.

Examples include:

- A US-listed common share.
- A Canadian-listed common share.
- An ADR.
- A Canadian Depositary Receipt (CDR).
- Different share classes.

SPDE must distinguish the security being assessed from the company whose financial statements and business information are being researched.

Where appropriate, multiple instruments belonging to the same issuer may reuse the issuer's financial statements and company-level research.

However, instrument-specific information must remain separate, including:

- Exchange.
- Trading currency.
- Share class.
- Security type.
- CDR or ADR status.
- Price history.
- Currency exposure and hedging characteristics.

A CDR must not be treated as interchangeable with its underlying US common share.

## 24.3 Proposed provider architecture

Provider adapters should be organized by data domain.

Suggested structure:

- `apps/api/src/providers/sec/`
- `apps/api/src/providers/sedar/`
- `apps/api/src/providers/news/gdelt/`
- `apps/api/src/providers/news/rss/`
- `apps/api/src/providers/research/openalex/`
- `apps/api/src/providers/research/patents/`
- `apps/api/src/providers/market-data/<provider>/`

These are architectural proposals, not confirmation that all adapters currently exist.

Each adapter should retrieve data without implementing SPDE's investment scoring rules.

A common acquisition workflow should handle:

1. Instrument and issuer identification.
2. Source retrieval.
3. Raw data preservation.
4. Data validation.
5. Normalization.
6. Deduplication.
7. Provenance and timestamps.
8. Storage.
9. Coverage and failure reporting.
10. Subsequent assessment using the approved methodology.

The system should support caching, timeouts, retries with exponential backoff, rate limiting, and tracking of the last successful retrieval.

---

# 25. Financial statements and fundamental data acquisition

## 25.1 US issuers — SEC EDGAR

SEC EDGAR is the preferred initial source for financial filings and standardized financial facts for US reporting issuers.

Relevant SEC resources include:

- Company submissions.
- Company Facts API.
- Company ticker and exchange reference data.
- Individual filing documents.
- XBRL financial facts.

The Company Facts service provides standardized financial observations for supported US-GAAP and IFRS taxonomy facts.

It can supply information such as:

- Revenue.
- Gross profit.
- Operating income.
- Net income.
- Earnings per share.
- Operating cash flow.
- Capital expenditures.
- Cash.
- Total assets.
- Liabilities.
- Equity.
- Debt-related facts.
- Dividends.
- Share repurchases.
- Research and development.
- Stock-based compensation.

Not every company reports every metric using the same taxonomy tags.

Company-specific custom XBRL tags are not necessarily included in the aggregated Company Facts response. Individual filings may need to be examined when standard facts are insufficient.

SEC facts should therefore be treated as reported observations, not as a guarantee that every required SPDE metric is available in a standardized form.

## 25.2 Foreign issuers reporting to the SEC

Some foreign companies have SEC filing obligations.

Depending on their reporting status, relevant filings can include:

- Form 20-F.
- Form 6-K.
- Form 40-F, where applicable.

The existence of a US listing does not guarantee that every foreign company has the same filing history or data availability.

SPDE must verify the issuer's actual SEC reporting identity and available filing history before assuming that five years of financial information can be retrieved.

## 25.3 Canadian-only issuers — SEDAR+

Canadian issuers listed only in Canada require a separate financial filing acquisition path.

SEDAR+ is the relevant public Canadian filing system.

It can provide access to documents such as:

- Annual financial statements.
- Interim financial statements.
- Management's discussion and analysis (MD&A).
- Annual information forms.
- Material change reports.
- Other continuous disclosure documents.

A supported, officially documented public bulk API has not yet been established for this project.

The implementation must verify permitted retrieval methods and applicable terms before automating collection.

Do not assume that SEC EDGAR covers all Canadian-listed issuers.

Do not assume that SEDAR+ provides the same standardized XBRL facts and retrieval capabilities as SEC Company Facts.

A Canadian filing adapter may need to extract financial information from filing documents and normalize it into SPDE's internal financial model.

## 25.4 Cross-listed issuers

Where a Canadian-listed company also has a US listing or SEC reporting identity, SPDE should investigate whether the US filing history can provide the underlying issuer's financial information.

This can reduce duplicated retrieval work.

However:

- The Canadian and US instruments remain separate.
- Financial statements must be associated with the correct issuer.
- Reporting currency must be preserved.
- Fiscal periods must be aligned.
- Accounting taxonomy must be identified.
- Share-class differences must not be ignored.
- ADR and CDR conversion ratios must not be confused with issuer-level financial data.

The system must not automatically associate two securities solely because their names look similar.

## 25.5 Financial normalization implementation status

The SEC financial normalization milestone has been implemented. `FinancialObservation` remains the raw compatibility layer; normalized metrics are stored at issuer level and remain independent of instrument identity.

Implemented and verified:

- Provider-qualified issuer identifiers and issuer-linked instruments/observations.
- Immutable, content-fingerprinted observation versions retaining exact decimal text, source units/currency, filing accession/date, and raw provider dimensions.
- A provider-independent metric catalog, provider mappings, canonical metric dimensions, and definitions for the broader SPDE financial metric set.
- Distinct `INSTANT` periods and `DURATION` annual/quarterly periods.
- Immutable normalized revisions with exact decimal values, derivation metadata, source fingerprints, and links to every source observation version.
- Explicit current-revision selection. Reported values take precedence over derived values; filing date, amendment status, algorithm version, provider/mapping priority, and ambiguity are handled deterministically. Incompatible units/currencies and unresolved provider dimensions are not combined.
- SEC normalization for reported annual and standalone quarterly facts, plus exact cumulative-to-standalone derivation for additive currency-amount flows when adjacent periods are available. Non-additive metrics such as EPS are not derived by subtraction.
- Idempotent import and normalization behavior, with missing or unsupported data surfaced as diagnostics rather than filled with invented values.
- `FinancialRecord` and its existing data remain unchanged and are retained during the transition. The new pipeline writes only normalized metric models; it does not project into or backfill `FinancialRecord`, nor automatically backfill legacy issuer relationships.

The additive migration includes a one-time initial version snapshot for each existing raw observation, marked `LEGACY_FLOAT`; it does not infer a currency or issuer relationship. The migration and legacy snapshot were validated against newly created disposable SQLite databases. The migration has **not** been applied to `dev.db` or the existing `test.db`; neither database was modified.

Remaining limitations:

- SEC Company Facts coverage is limited to the supported standard taxonomies and mapped tags. Provider-specific dimensional contexts are preserved when supplied, but Company Facts does not expose every filing context.
- EBITDA, free cash flow, and total debt are currently reported unavailable; they are not calculated or aggregated. Short-term and long-term debt remain distinct.
- Legacy instrument-key observations remain unlinked to issuers as authorized; the first post-migration import may create issuer-keyed observations alongside them. No automatic association/backfill is performed.
- No Canadian SEDAR+ or other provider adapter is implemented.
- No scoring, valuation, or investment-decision logic consumes these metrics yet.

This earlier next-step recommendation is superseded by the Stage 0 approval and Stage 1 evidence-validation authorization in section 25.8.

## 25.6 Financial data integrity stabilization

This update supersedes earlier status and test notes that describe the API test runner using `apps/api/prisma/test.db`.

The following stabilization changes were implemented and verified:

- Runtime metric-catalog seeding creates missing defaults without resetting existing definitions, mapping metadata, or disabled mappings.
- Normalization reconciles prior selections only when the input is an authoritative, complete snapshot. Incomplete/default inputs do not withdraw metrics. Authoritative invalidation, reclassification, remapping, unmapping, and ambiguity update explicit selection status/reason while retaining immutable revisions and provenance.
- Shared-issuer coverage verifies that two instruments associated with one issuer can access the same issuer-level normalized history without duplicating raw observations. `FinancialObservation.instrumentId` continues to identify the acquisition/import instrument.
- API tests use a unique temporary SQLite database per run, apply migrations only there, and remove only that run's directory. The root test command invokes the isolated API runner before web tests; direct API Vitest invocation is guarded.
- The SEC dimension-translation framework remains deferred until a provider requiring it is introduced. Selection status is mutable on the normalized metric; a separate append-only selection-decision history is not implemented.

Verification: API TypeScript build passed during the stabilization implementation. The final root `pnpm test` run passed: API 22 files / 136 tests and web 2 files / 13 tests. Seven existing migrations were applied only to the API runner's newly created temporary SQLite database, and its temporary directory was removed. No migration was applied to `dev.db` or the existing `test.db`; no development or existing test database was modified.

## 25.7 SEC Company Facts snapshot completeness validation

SEC snapshot completeness now requires a non-empty facts object containing structurally valid taxonomy, concept, unit, and observation records. Fact values and dates are validated before the payload can be considered authoritative. Taxonomy names are not hard-coded by the validator, so valid IFRS and DEI taxonomy structures are accepted; metric extraction remains limited to the supported `us-gaap` and `ifrs-full` mappings.

Missing, null, empty, or malformed facts return `isComplete: false`, produce no observations from the invalid payload, and include an explicit limitation stating that normalization is non-authoritative and existing selections are retained. The SEC route passes this state as `INCOMPLETE`; the existing normalizer skips reconciliation for incomplete inputs. Structurally valid payloads remain complete even when individual metrics are unavailable.

Verification: API TypeScript build passed; the isolated API suite passed (22 files, 144 tests). Seven migrations ran only against the test runner's temporary SQLite database, which was removed. No schema or migration changes were made, and neither `dev.db` nor the existing `test.db` was modified.

## 25.8 Phase 1 Stage 0 approval and Stage 1 pilot evidence

**Stage 0 is complete and approved as of 2026-12-04.** The approvals establish policies and an evidence plan; they do not authorize resolver implementation or make the current selection behavior compliant.

The four approved selection policies are:

1. **Observation-version adjudication:** Exact content repeats are idempotent. Substantive differences within one observation identity/accession remain unresolved. Retrieval time, source precision, insertion order and fingerprint order do not establish authority; any correction rule must be separately documented.
2. **Filing/restatement precedence:** Compare only the same exact concept and compatible context, period and unit. A formal amendment supersedes only a fact it demonstrably affects; `/A` alone is insufficient. A later filing supersedes a comparative only when it explicitly revises/restates that value. Identical repeated values corroborate; unexplained differences remain unselected.
3. **Source-concept precedence:** Resolve filing candidates within each exact concept first. Versioned registry priority may be used across concepts only after semantic equivalence and context compatibility are reviewed. Otherwise preserve conflicts unselected.
4. **Reported-versus-derived selection:** For the same metric, period and dimensions, prefer an eligible reported standalone quarter to a compatible cumulative-to-standalone derived quarter; retain both and use the derived value only as fallback. This does not authorize cross-metric calculations or subtraction of non-additive facts.

The existing ranked selection logic has not been changed and does not implement these four independent stages. Its current behavior is not newly approved by Stage 0. Do not treat this policy approval as authorization to change selection code or as evidence that existing selections comply.

### Approved pilot candidates

The approved US-GAAP pilot cohort is Apple, Microsoft and Walmart. The approved canonical fact candidates are `revenue`, total `netIncome` (not parent-attributable net income), basic and diluted `eps`, `operatingCashFlow`, `capitalExpenditure` and `totalAssets`. These are investigation candidates, not approved production mappings. Validate each exact concept's accounting definition, unit, period, scope and sign against the filings before accepting a mapping. IFRS validation is outside this pilot.

The approved filing accessions are evidence candidates, each set comprising Q1–Q3 and the corresponding annual filing:

| Issuer | Q1 | Q2 | Q3 | Annual filing |
|---|---|---|---|---|
| Apple | `0000320193-26-000006` | `0000320193-26-000013` | `0000320193-26-000020` | `0000320193-26-000026` |
| Microsoft | `0001193125-25-256321` | `0001193125-26-027207` | `0001193125-26-191507` | `0001193125-26-323660` |
| Walmart | `0000104169-26-000102` | `0000104169-26-000154` | `0000104169-26-000174` | `0000104169-26-000055` |

The accession, filing-type and date metadata was checked against SEC submissions. **At Stage 0 close, only Apple's annual filing contents had been inspected; Stage 1 results are recorded in section 25.9.**

### Verified Apple multiple-context evidence

Apple's FY2026 Company Facts response contains `us-gaap:NetIncomeLoss` for 2025-09-28 through 2026-09-26: USD 132,175,000,000, accession `0000320193-26-000026`, form `10-K`. The corresponding Inline XBRL filing has matching concept, period, unit and value in contexts `c-1` and `c-33`. `c-1` is an un-dimensioned context used for the primary statement's net-income fact; `c-33` includes `StatementEquityComponentsAxis=RetainedEarningsMember` and is used in the retained-earnings roll-forward. This is a real accession-backed example of why concept/period/unit/value alone do not uniquely identify a context. It does not establish a general scope rule or prove that other Company Facts observations are consolidated.

Source: [Apple 2026 Form 10-K](https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/aapl-20260926.htm) and [SEC Company Facts for Apple](https://data.sec.gov/api/xbrl/companyfacts/CIK0000320193.json). At Stage 0 close, a local evidence fixture had not yet been created; see section 25.9.

### Stage 1 authorization at Stage 0 close: Pilot Evidence Validation

Stage 1 was authorized for evidence validation only:

- Retrieve and inspect the remaining 11 approved filings.
- Validate each candidate fact against actual filing concepts, definitions, units/currencies, period kinds and boundaries, scope and signs.
- Capture a reproducible Apple multiple-context fixture containing the Company Facts observation, Inline XBRL fact(s), resolved contexts, dimensions and filing locations.
- Determine whether the pilot filings provide evidence for parent-only and segment contexts; do not assume that they do.
- Record unsupported, unavailable or ambiguous facts without forcing mappings or selecting a value.

**Not authorized in this stage:** adding a parser dependency; implementing a filing-context resolver; changing the current ranked selection logic; enabling or changing production mappings; changing application code; or modifying schemas, migrations or databases. No database operation is authorized. Any implementation work requires a later approval gate after the evidence review.

## 25.9 Stage 1 pilot evidence review

The approved 12 accessions (Apple, Microsoft and Walmart Q1–Q3 and annual filings) have now been retrieved and reviewed for the current-report-period candidate facts. The evidence inventory and source-concept findings are in [Phase 1 Pilot Evidence Review](./phase1-pilot-evidence-review.md). The reproducible Apple Company Facts / Inline XBRL contexts and filing locations are in [the Apple FY2026 context fixture](./apple-fy2026-xbrl-context-fixture.json).

The review found matching filing facts for the candidate observations, but exposed unresolved semantic conflicts: Walmart reports net sales and total revenues as different concepts and values; it also reports parent-attributable net income and total net income as different concepts and values. Existing mapping priority must not resolve these conflicts automatically. The source concepts, units and period kinds are documented in the review; reported capex values and statement presentation do not authorize an implicit sign transformation.

Segment and geographic contexts are present, including two Apple facts with the same concept, period, unit and value in different dimensional contexts. No positively established parent-only financial-statement context or `/A` amendment/restatement example was found in the approved pilot. Parent-member dimensions in equity contexts are not parent-only evidence. Scope must remain unknown unless supported by filing-level evidence.

The Stage 1 evidence review is delivered, but it does not approve production mappings or close the remaining semantic validation gates. The reviewed filing cohort does not demonstrate parent-only scope or amendment/restatement precedence. **No resolver, parser dependency, selection-logic change, mapping change, code, schema, migration, test or database operation is authorized.** The next step is review of the evidence and explicit approval of any remaining mapping decisions before implementation is considered.

After the Stage 1 review, the following metric semantics are approved for documentation purposes, but no mapping or implementation is authorized:

- `revenue` means the issuer's reported consolidated top-line revenue for the reporting period, as defined by its applicable accounting framework and business model, excluding amounts separately presented that are not classified as revenue. Net sales and total revenues remain distinct concepts where reported. Bank and insurer ordinary revenue is not excluded by this wording.
- `netIncome` means consolidated net income/loss including noncontrolling interests.
- `netIncomeAttributableToParent` means net income/loss attributable to the parent.

These distinctions do not classify `NetIncomeLoss` universally as parent-attributable or `ProfitLoss` universally as total consolidated income. Every source concept remains a candidate until taxonomy definitions and actual filing presentation/context establish eligibility. `netSales` remains a candidate metric, not a production catalog key. No mapping, resolver, ranking, schema or database change is approved.

The OCF semantic review is approved for documentation purposes:

- Canonical OCF is the complete consolidated net cash provided by or used in operating activities for the reporting period under the applicable framework.
- Discontinued-operation amounts remain in the canonical total when the complete reported total includes them. Continuing-operation-only or discontinued-operation-only facts are separate candidates and are not substitutes.
- `us-gaap:NetCashProvidedByUsedInOperatingActivities` and `ifrs-full:CashFlowsFromUsedInOperatingActivities` remain candidates, not approved production mappings.
- OCF is duration-based. Filing period boundaries control compatibility, and Apple/Walmart cumulative-YTD observations are not converted into quarters merely from `fp`.
- Deriving a standalone quarter requires compatible issuer, consolidated scope, metric/source concept, currency/unit, fiscal-year start, boundaries, framework and dimensions, plus exact decimal arithmetic. Prefer an eligible reported standalone quarter.
- Require verified monetary units and reporting currency from filing evidence, with source scaling and decimals preserved. No implicit FX conversion or incompatible-unit subtraction is permitted.
- Preserve the reported OCF sign; no OCF sign transformation is authorized.

This approval does not authorize mappings, ranking changes, parsers/resolvers, schema changes, database changes or implementation.

Revenue Growth semantic review is approved for documentation purposes:

- Canonical formula: `(current consolidated revenue / prior comparable consolidated revenue) - 1`.
- Two interpretations are distinguished: `as-reported-period growth` and `period-adjusted comparable growth`.
- As-reported-period growth does not silently adjust period length or revenue. A 52-week versus 53-week comparison may be reported as growth with a comparability qualification, not as organically or mechanically normalized comparable growth.
- Period-adjusted comparable growth requires a separately approved adjustment methodology.
- Annual YoY is the primary comparison, quarterly YoY is the secondary comparison, and quarterly QoQ is supplementary momentum evidence.
- Actual start/end dates and period keys are retained. Compatibility means equivalent fiscal reporting windows, not identical calendar dates.
- Annual YoY compares compatible annual fiscal windows, quarterly YoY compares the same fiscal-quarter position in comparable fiscal years, and quarterly QoQ compares immediately consecutive fiscal quarters.
- Ordinary stub periods are excluded. YTD revenue is not standalone-quarter revenue.
- Prior revenue equal to or below zero makes growth unavailable. Negative current revenue preserves a mathematically valid positive-base result and produces `NEGATIVE_CURRENT_REVENUE`; no absolute-value or sign transformation is used.
- The initial metric is consolidated revenue only. Segment, geographic and parent-attributable revenue are excluded.
- Framework differences require demonstrable comparability or make growth unavailable. Currency conversion and organic growth remain deferred.
- Source concepts remain candidates. Restatements and source conflicts follow the approved precedence policies.
- A Revenue Growth result requires an unambiguous two-period derived identity containing both operand period IDs, both operand revision IDs, comparison basis, growth interpretation, formula identity/version and canonical dimensions. The physical schema and implementation design are unresolved and require separate approval.

This semantic approval does not approve source mappings, ranking, calculation code, parsers, schemas, migrations, databases, tests or implementation.

Operating Expenses semantic review is approved for documentation purposes:

- Canonical metric: complete reported consolidated Operating Expenses for the reporting period, outside direct Cost of Revenue.
- Eligibility requires the issuer-disclosed subtotal's complete meaning and its relationship to Cost of Revenue. A label or superficially similar tag is insufficient.
- Operating Expenses is reported-only. SG&A, R&D, stock-based compensation, restructuring, impairment or other partial facts must not be aggregated.
- Nature-of-expense categories must not be independently allocated into Operating Expenses.
- Gross Profit minus Operating Income is not an automatically approved reconstruction of Operating Expenses.
- Adjusted or non-GAAP operating-expense subtotals are excluded from the canonical metric.
- A complete reported subtotal retains unusual, restructuring, impairment, acquisition-related and other operating charges included in the issuer's presentation.
- Presentation basis remains source/interpretation metadata, not an approved canonical dimension.
- Annual and quarterly facts require compatible classification and presentation. Missing or incomplete subtotals remain unavailable.
- Preserve source signs, currency/unit, reporting-period boundaries and provenance.
- Banks, insurers and financial institutions remain conservative; no conventional operating-expense subtotal is manufactured.
- Source mappings, derivation, sign normalization, Gross Margin, scoring, ranking and implementation remain deferred.

This semantic approval does not approve source mappings, ranking, calculation code, parsers, schemas, migrations, databases, tests or implementation.

Cost of Revenue semantic review is approved for documentation purposes:

- Canonical definition: complete direct costs associated with recognized revenue in the issuer's evidenced consolidated accounting presentation.
- The issuer's accounting presentation controls eligibility. Economic intuition and expense labels are insufficient.
- Function-of-expense and nature-of-expense presentations are distinguished. Nature-of-expense facts must not be independently allocated into Cost of Revenue. No allocation or reconciliation is approved now.
- Depreciation, amortization, distribution, fulfillment, stock-based compensation, restructuring and impairment may qualify only when filing evidence establishes inclusion in the issuer's complete direct-cost presentation.
- A complete issuer-disclosed subtotal may qualify outside primary statements when meaning, scope, period, currency/unit and provenance are established. The subtotal is reported evidence, not automatically derived evidence.
- Consolidated completeness forbids double-counting consolidated and segment amounts and forbids uneliminated intersegment amounts as consolidated costs.
- Banks, insurers and other financial institutions receive conservative treatment. Interest expense, loan losses, claims and benefits must not be forced into conventional Cost of Revenue.
- Preserve raw source values and signs. A future sign normalization may produce a positive expense magnitude only through explicit, reviewed and versioned provenance.
- Actual reporting-period start/end dates, fiscal-year boundaries and duration control period compatibility. Filing dates and accession records are provenance, not reporting-period boundaries.
- YTD facts remain YTD and are not standalone quarters. Discontinued-operation presentation must remain compatible with the corresponding Revenue operand.
- US-GAAP/IFRS mappings, component aggregation, allocation, sign normalization, Gross Profit derivation, Gross Margin, reported-versus-derived selection, ranking, scoring and implementation remain deferred.

This semantic approval does not approve source mappings, ranking, calculation code, parsers, schemas, migrations, databases, tests or implementation.

Gross Profit semantic review is approved for documentation purposes:

- Canonical definition: consolidated gross profit is revenue less direct costs of revenue in the issuer's applicable accounting presentation, before broader operating expenses.
- A reported Gross Profit subtotal or a derived revenue-minus-cost-of-revenue amount may represent the metric only under the separately approved source or calculation rules.
- Negative Gross Profit is valid.
- Gross Profit is unavailable when the issuer's accounting presentation does not support a defensible, comparable gross-profit concept.
- Conventional Gross Profit must not be assumed meaningful for banks, insurers or other financial institutions. It must not be manufactured to populate a score.
- A reported subtotal requires verified economic meaning and consolidated scope. It may qualify outside a primary face statement when reliable filing evidence establishes its meaning, period and provenance. Source location alone does not determine eligibility.
- Cost of Revenue requires separate semantic approval before any derived Gross Profit calculation. It is not a prerequisite for an independently verified reported subtotal.
- Reported and derived revisions remain distinct; neither automatically supersedes the other.
- Revenue and cost operands must have demonstrably equivalent continuing/discontinued-operation presentation scope. Complete consolidated scope may retain or exclude discontinued-operation amounts only as supported by comparable presentation.
- Duration, fiscal-period, YTD, standalone-quarter, exact-decimal, sign, currency and provenance requirements remain in effect.
- Source mappings, Cost of Revenue semantics, derived calculations, reported-versus-derived selection and Gross Margin remain deferred.

This semantic approval does not approve source mappings, ranking, calculation code, parsers, schemas, migrations, databases, tests or implementation.

Net Income Growth (netIncomeGrowth) semantic approval is recorded for Architect Revision 2, approved by the user on 2026-12-07 and independently reviewed by the Repository Engineer with no substantive blockers.

- **Canonical identity and dependency:** A derived percentage change between two eligible, comparable issuer-reported netIncome observations. It is SPDE-derived, not issuer-reported growth, and uses no alternative earnings measure. Both operands must independently satisfy the approved netIncome policy.
- **Formula:** ((current net income - prior comparable net income) / prior comparable net income) × 100. The prior-period denominator must be strictly positive. Positive prior to positive, zero or negative current income is eligible; zero current is exactly −100%, and negative current preserves the mathematical result. Zero or negative prior income makes percentage growth ineligible. A genuine 0% result is distinct from missing or ineligible.
- **Canonical scope and attribution:** Match issuer, reporting entity, verified scope, attribution, applicable discontinued-operations basis and comparable accounting/reporting basis, supported by evidence. Where consolidation applies, use complete consolidated total net income including NCI. Parent-attributable/common-shareholder or narrower income is not a substitute and cannot be mixed with consolidated total income. Issuer-level income is permitted where consolidation does not apply. Other attribution bases are permitted only where separately allowed by the approved netIncome policy and remain distinct. Unknown/unverified dimensions do not establish compatibility.
- **Discontinued operations:** Both observations require the same applicable discontinued-operations basis. A presentation change is acceptable only when issuer evidence establishes a sufficiently comparable complete basis under the approved netIncome policy. Do not infer or reconstruct missing amounts from continuing/discontinued results, tax, pretax income or other components.
- **Period comparisons:** Annual compares with the immediately preceding fiscal year; standalone quarterly compares with the corresponding fiscal quarter in the preceding fiscal year. Preserve actual dates, duration and fiscal position. Do not mix annual/quarterly, standalone/cumulative, incompatible durations, or fiscal/calendar periods based only on matching labels. Sequential quarterly growth, TTM, CAGR and ordinary YTD-to-standalone derivation are excluded. Assess 52-/53-week periods without silent normalization.
- **Source-pair identity and revisions:** Each result retains the exact current- and prior-period netIncome observation identities and source/revision provenance, issuer/entity, scope/attribution, discontinued-operations basis, comparison type, period boundaries/durations, currency/units, formula version and calculation precision. Different eligible source pairs remain distinct. Preserve original and revised observations and results; no automatic latest-filing/revision preference is established.
- **Currency, precision and evidence:** Both operands require the same reporting currency and compatible units. Use retained source precision; display rounding does not overwrite the calculation result. No FX conversion, estimation, unsupported reconstruction, alternative earnings measure or operand rounding.
- **Related metrics and interpretation:** EPS, EBITDA, Adjusted EBITDA, Operating Income, tax and interest metrics remain distinct and cannot replace or reconstruct netIncome. Growth is historical accounting evidence, not a forecast or standalone assessment of operating performance or earnings quality.
- **Deferred work:** Sequential quarterly growth, TTM, CAGR, forecasts, adjusted net income growth, absolute net-income change as a substitute, automated source selection, mappings, parsers, physical two-period schema/implementation, database changes, scoring, valuation and downstream calculations remain outside this approval.

**Approval boundary:** This is semantic approval only. No source mappings, parsers, source selection, calculations, schema/database, tests, scoring, valuation or implementation changes are authorized.

**Approval provenance:** On 2026-12-07, the user granted final semantic approval for Architect Revision 2, including Findings A–C, their resolutions and the attribution-variant clarification. The Repository Engineer's second independent review found no substantive blockers. The user separately authorized documentation-only updates to this status file and the financial metric catalog decisions document.

The CapEx semantic review is approved for documentation purposes:

- Canonical CapEx is gross consolidated cash expenditure on PP&E.
- Include identifiable PP&E cash purchases.
- Exclude bundled asset acquisition amounts unless filing evidence reliably establishes the PP&E portion.
- Exclude business combinations, intangibles, goodwill, acquired/internally developed software, noncash PP&E additions, lease payments as an assumed equivalent and PP&E disposal proceeds.
- `us-gaap:PaymentsToAcquirePropertyPlantAndEquipment` remains a candidate, not an approved production mapping. No IFRS CapEx mapping is proposed.
- Preserve raw source values and signs. A reviewed sign normalization may produce a positive spending magnitude; the normalized result remains `valueOrigin=REPORTED`, not `DERIVED`, with transformation metadata and source provenance.
- CapEx is duration-based. FCF and cross-metric relationships remain deferred.

This approval does not authorize mappings, ranking changes, parsers/resolvers, schema changes, database changes or implementation.


## Approved Free Cash Flow (`freeCashFlow`) semantic policy

**Status:** Final semantic approval granted by the user on 2026-12-07 for Architect Revision 2. The Architect proposal and independent Repository Engineer review are complete with no substantive blockers. This update records the semantic decision only.

- **Canonical identity and formula:** `freeCashFlow` is SPDE-derived, duration-based Free Cash Flow calculated as eligible canonical operating cash flow less eligible positive capital-expenditure spend magnitude: `operatingCashFlow - capexSpendMagnitude`. It is not an issuer-reported standardized FCF measure. Preserve negative and zero results when valid; do not floor at zero.
- **Input eligibility:** Each operand must independently satisfy its approved `operatingCashFlow` or CapEx semantic policy. OCF is the complete eligible consolidated net cash provided by/used in operating activities. CapEx is eligible gross consolidated cash expenditure for PP&E, excluding the categories specified in its approved policy. No alternative metrics, partial components or issuer-defined FCF substitutes may replace either operand.
- **Compatibility:** Pair operands only when issuer and reporting entity, complete reporting scope, reporting-period start/end boundaries and duration, currency, units/scaling, accounting/reporting basis and discontinued-operations treatment are demonstrably compatible. Both operands must cover the same eligible economic period and presentation scope. Do not infer or reconstruct missing discontinued-operation amounts, adjust mismatched periods, convert currencies or silently rescale values.
- **Quarterly periods and derivation authority:** Preserve annual, directly reported standalone-quarter and cumulative/YTD observations as distinct durations. Apply only the derivation authority independently granted by each input metric's policy. The approved OCF policy permits standalone-quarter derivation from compatible cumulative observations under its strict conditions; the current CapEx policy does not authorize cumulative-to-standalone-quarter derivation. Therefore cumulative-only CapEx cannot support standalone-quarter FCF. A standalone-quarter OCF that is directly reported or validly derived under its own policy may be paired only with directly reported eligible standalone-quarter CapEx. Do not derive standalone-quarter FCF by subtracting or otherwise transforming cumulative CapEx.
- **CapEx spend magnitude and provenance:** The raw CapEx observation and sign remain immutable. A positive spend magnitude is eligible only through the explicit, reviewed, versioned sign transformation allowed by the approved CapEx policy; no blanket absolute-value or negation rule is authorized. Preserve transformation identity/version, method and parameters, implementation version where applicable, source fingerprint and a link to the unchanged original observation. The normalized magnitude retains `valueOrigin=REPORTED`; the FCF result itself is derived.
- **Reported versus derived FCF:** Preserve canonical SPDE-derived FCF separately from any issuer-reported FCF, even when they refer to the same issuer and period. Issuer-reported FCF is not automatically eligible as canonical `freeCashFlow`, is not an operand substitute and does not supersede the canonical calculation. Preserve each observation's origin, source, revision and provenance.
- **Identity, precision and revisions:** A derived FCF result must retain the exact eligible OCF and CapEx operand observation/revision identities, their source provenance and normalized CapEx transformation provenance, issuer/entity and scope, period boundaries/duration, discontinued-operations basis, currency/units/scaling, formula identifier/version and calculation precision. Different eligible operand pairs or revisions remain distinct. Preserve raw inputs and historical results; do not overwrite prior results or assume the latest retrieved source is automatically the valid revision. Use exact retained decimal precision for calculation; display rounding must not overwrite the result.
- **Unavailable and prohibited cases:** If either operand is missing, incomplete, ineligible or incompatible, FCF is unavailable. Do not estimate, reconstruct, infer, use partial CapEx, substitute issuer-reported FCF, apply unsupported transformations, pair incompatible periods/scopes or create a result from mismatched discontinued-operations coverage.
- **Approval boundary:** This is semantic approval only. It does not authorize source mappings, source selection or ranking, parsers/resolvers, normalization or observation-selection changes, standalone-quarter CapEx derivation, calculation code, tests, schema/database changes, ingestion, scoring, valuation or downstream calculations. Each requires separate review and authorization.

**Approval provenance:** On 2026-12-07, the Architect submitted Revision 2 following the Repository Engineer's independent reviews. Revision 2 resolved the identified CapEx sign/provenance, asymmetric quarterly derivation-authority, discontinued-operations compatibility and reported-versus-derived identity issues. The Repository Engineer found no substantive blockers and recommended final semantic approval. The user granted final semantic approval. No implementation or source-mapping work is authorized.

## Approved Free Cash Flow Growth (`freeCashFlowGrowth`) semantic policy

**Status:** Final semantic approval granted by the user on 2026-12-07 for Architect Revision 2. The Repository Engineer's final independent review found no substantive blockers; Findings A–G are resolved. This entry records semantic approval only.

- **Canonical identity and dependency:** `freeCashFlowGrowth` is a derived percentage change based exclusively on two eligible canonical SPDE `freeCashFlow` observations. It is not issuer-reported growth or a substitute for the approved FCF measure. Both operands must independently satisfy the complete approved `freeCashFlow` policy.
- **Formula:** `((current FCF - prior FCF) / abs(prior FCF)) × 100`. Prior-period FCF must be nonzero. Negative prior FCF is eligible; the denominator uses its absolute magnitude, so the result is change relative to the magnitude of the prior deficit, not conventional positive-base growth.
- **Sign and zero handling:** Preserve an explicit classification for positive-to-positive, positive-to-zero, positive-to-negative reversal, negative-to-negative, negative-to-zero and negative-to-positive reversal. Zero current FCF is valid; zero prior FCF makes the percentage unavailable. Missing, incomplete or ineligible FCF is never treated as zero.
- **Inherited FCF policy:** All approved FCF input, compatibility, derivation, CapEx transformation, provenance and period restrictions apply unchanged. Cumulative-only CapEx cannot support standalone-quarter FCF; no cumulative-to-standalone-quarter CapEx derivation is authorized.
- **Pairwise compatibility:** In addition to independent operand eligibility, require demonstrable compatibility in issuer/reporting entity, reporting and consolidation scope, accounting/reporting basis, discontinued-operations treatment, currency, units/scaling and fiscal-period basis. Unknown, conflicting, unverified or incompatible dimensions make growth unavailable.
- **Period comparisons:** Annual compares with the immediately preceding fiscal year; standalone quarterly compares with the corresponding quarter in the prior fiscal year. Require compatible fiscal identity, boundaries and duration, with affirmative evidence for unusual calendars or reporting-period changes. Exclude sequential-quarter, TTM, annual/quarterly, standalone/cumulative and incompatible-duration comparisons.
- **Identity, provenance and revisions:** Preserve exact current/prior FCF observation and revision IDs, period identities and comparison relationship, all inherited OCF/CapEx and CapEx-transformation provenance, formula/calculation version, calculation precision and sign-transition classification. Distinct source pairs/revisions remain distinct. Preserve historical results tied to original operands; recalculations are separately identifiable and do not silently overwrite prior results.
- **Interpretation and exclusions:** Use retained precision; display rounding does not overwrite calculation results. The metric is historical evidence, not a standalone measure of financial health or a forecast. No FCF reconstruction, alternative FCF substitution, FX conversion, unsupported normalization, estimation, forecast, sequential-quarter growth or TTM.
  
**Approval boundary:** Semantic approval only. No mappings, source selection, parsers/resolvers, normalization or observation selection, calculation code, tests, physical two-period identity/schema, database changes, scoring, valuation or downstream implementation is authorized.

**Approval provenance:** On 2026-12-07, the Architect submitted Revision 2 addressing Repository Engineer Findings A–G. The Repository Engineer's final independent review found no substantive blockers. The user granted final semantic approval and separately authorized this documentation-only update. The approved dependency is `freeCashFlow`.




## Approved Income Tax Expense (`incomeTaxExpense`) semantic policy

**Status:** Final semantic approval granted by the user on 2026-12-06. Architect proposal and independent Repository Engineer review passed, including resolution of Findings A–E. Documentation-only repository update authorized.

- **Canonical definition:** Issuer-reported income tax expense or benefit recognized in P&L for a defined reporting period under the applicable accounting framework and within the issuer's complete eligible financial reporting presentation. Include continuing and discontinued operations when both form part of the complete P&L result. Both expenses and benefits qualify.
- **Tax classification:** Eligibility follows classification as income tax under the applicable accounting framework, supported by issuer evidence. A label or nearby presentation alone is insufficient. Taxes based on taxable profits generally qualify; payroll, property, sales, excise and similar levies, and taxes based on revenue, production or other non-profit measures, do not qualify merely because they appear near income tax expense. An unusual levy qualifies only when the framework classifies it as income tax.
- **Recognition location:** Only P&L-recognized tax is eligible. OCI and direct-equity tax are excluded and must never be combined with P&L tax. Cash-flow amounts are not substitutes. A note may establish the amount when it demonstrates P&L recognition, period, scope, composition and relationship to the complete P&L result.
- **Reporting entity and completeness:** Where consolidated financial statements are required or presented, use the complete consolidated presentation. Where the issuer has no subsidiaries and is not required to prepare consolidated statements, its complete issuer-level presentation may qualify. Parent-only statements cannot substitute when consolidation is required; segment-only and other partial scopes are ineligible. Do not allocate consolidated tax expense to parent or NCI. Establish tax scope independently from Pretax Income and Net Income.
- **Continuing/discontinued operations:** The complete amount includes P&L tax for both when both form part of the complete eligible result. Continuing-only tax is not complete when discontinued-operation tax is excluded. Incorporate discontinued-operation tax only when issuer evidence establishes its amount, period, P&L recognition, eligible scope and relationship to the complete result. Never infer it from after-tax discontinued income/loss. Preserve partial disclosures as partial evidence, not as the canonical complete observation. If complete P&L coverage cannot be established, the canonical observation is unavailable.
- **Current/deferred components:** Prefer the reported complete P&L total. Aggregate components only when issuer evidence establishes that each is P&L-recognized, collectively complete, mutually exclusive/non-overlapping, compatible in period, scope, currency, unit and scale, reconciled or demonstrably related to the complete P&L amount, and excludes OCI/equity portions. Preserve independent component signs and follow issuer reconciliation, not assumed sign conventions. If recognition location or completeness is unproven, do not construct a total. Never double-count or add components to a reported total. Components are supporting evidence, not separate canonical metrics.
- **Unusual items and reported-only boundary:** Retain unusual/discrete items included in reported P&L tax; do not normalize, remove or annualize. Do not estimate or derive tax expense from Pretax Income, Net Income, effective/statutory rates, cash taxes, tax balances, deferred-tax balances/movements, historical rates, forecasts or partial/unreconciled components.
- **Period identity:** Duration metric. Preserve annual, issuer-reported standalone-quarter, YTD and other reported duration periods; YTD is not a standalone quarter. Standalone-quarter derivation and TTM remain deferred and require separate approval.
- **Preservation:** Preserve expense/benefit signs, independent component signs, precision, currency, unit, scale, period boundaries, recognition location, reporting scope, operation presentation and provenance. No absolute-value conversion, implicit FX/scaling, rounding, typography-based sign inference or expense/benefit conversion.
- **Evidence and revisions:** Financial statements and notes are primary evidence; tags, labels or numerical matches alone are insufficient. Preserve original observations and issuer revisions. Supersession requires the same underlying complete P&L measure and compatible reporting entity/scope, period/fiscal boundaries, framework, recognition location, complete P&L coverage, currency, unit and scale. A changed current/deferred component allocation or presentation does not automatically change canonical identity if the complete P&L measure remains semantically equivalent, as established by issuer evidence. A change that alters scope or meaning (including exclusion of discontinued-operation tax, inclusion of OCI, or a partial presentation) is not an ordinary revision of the same measure. Latest retrieval is not automatically the latest valid issuer revision.
- **Related metrics:** Do not derive tax expense from `pretaxIncome` or `netIncome`, allocate it using `netIncomeAttributableToParent`, or use it as an EPS numerator/reconstruction basis. Effective tax rate is a separate derived ratio; cash taxes are cash-flow information; deferred-tax balances are balance-sheet measures. No previously approved metric is modified.
- **Deferred:** Effective tax rate; normalized/adjusted/statutory tax metrics; cash-tax metrics; separate canonical current/deferred metrics; tax reconciliation/discrete analytics; tax forecasting/growth; standalone-quarter derivation and TTM; SEC/XBRL, IFRS, provider and Canadian SEDAR+ mappings; parsers/resolvers, normalization, ingestion and observation selection; schema/database, scoring, valuation and implementation.

**Approval boundary:** This is semantic approval only. No source mappings, parser/resolver, schema, database, ingestion, calculation, scoring, valuation or implementation change is authorized.

**Approval provenance:** On 2026-12-06, the Architect submitted the consolidated proposal, the Repository Engineer independently reviewed it and resolved Findings A–E, and the user granted final semantic approval. The user subsequently authorized the documentation-only update.



## Approved Depreciation and Amortization semantic policy

**Status:** Final semantic approval granted by the user on 2026-12-07, following Architect proposal and independent Repository Engineer review. Documentation-only update authorized.

The canonical `depreciationAndAmortization` measure is the complete qualifying depreciation, amortization and depletion expense actually recognized in P&L during the reporting period under the applicable accounting framework and the issuer's complete eligible financial reporting presentation. It is not all D&A incurred, capitalized, disclosed as asset consumption or added back in cash flow.

- **Eligible components:** Include qualifying depreciation of tangible assets and right-of-use assets; amortization of intangible assets; goodwill amortization only where permitted and actually recognized under the applicable framework; and depletion of identifiable natural-resource assets when recognized as P&L expense. Preserve component detail where disclosed. Exclude impairment and reversals, disposal gains/losses, nonqualifying write-offs, exploration expenditures not qualifying as D&A, liability accretion, financing-cost amortization and unrelated operating/production costs.
- **P&L recognition versus capitalized D&A:** Eligibility requires evidence that the amount was recognized as P&L expense in the reporting period. D&A capitalized into inventory, work in progress or another asset is excluded until subsequently recognized in P&L. Manufacturing depreciation included in inventory cost may qualify in the later period when the related inventory cost is recognized in cost of sales, if its D&A content is established. A combined incurred/expensed amount without reliable separation cannot establish the canonical observation.
- **Recognition location and evidence:** P&L-recognized amounts qualify; amounts recognized in OCI or directly in equity are excluded and must not be combined with P&L amounts. Financial statements and notes are primary evidence. A note may establish the P&L-recognized amount when period, scope, composition and recognition are established. A cash-flow D&A add-back is supporting/corroborating evidence only and cannot independently establish canonical eligibility, even when explicitly labelled D&A or reconciled; it must not be substituted for the separately established P&L amount.
- **Reporting scope:** Use the complete consolidated presentation where consolidated statements are required or presented. Where the issuer has no subsidiaries and no consolidation requirement, its complete issuer-level presentation may qualify. Parent-only statements cannot substitute where consolidation is required; segment-only and other partial scopes are ineligible. Establish D&A scope independently. Do not gross up D&A of associates or joint ventures accounted for under the equity method.
- **Functional completeness:** Capture qualifying D&A recognized in P&L across cost of revenue/sales, SG&A, R&D, other operating expenses and separately presented lines. Aggregate components only when issuer evidence establishes P&L recognition, complete eligible scope, mutually exclusive/non-overlapping composition, compatible period, accounting presentation, currency, unit, scale and issuer-supported signs. Never add a reported total to its components. Partial functional disclosures cannot be promoted to the complete canonical amount.
- **Impairment and unusual items:** Impairment losses and reversals are excluded. A combined D&A/impairment amount is ineligible as canonical D&A when the qualifying D&A portion cannot be reliably separated; preserve the combined disclosure as evidence. Unusual or accelerated depreciation, amortization or depletion remains eligible when it is genuinely qualifying P&L expense; do not normalize or remove it.
- **Continuing and discontinued operations:** The complete canonical amount includes qualifying P&L D&A for continuing and discontinued operations when both form part of the complete eligible presentation. Continuing-only or discontinued-only amounts are not substitutes for the complete amount. Incorporate separately disclosed discontinued-operation D&A only when issuer evidence establishes amount, period, P&L recognition, scope and relationship to the complete presentation. Never infer missing D&A from operating results. If complete coverage cannot be established, the canonical observation is unavailable; preserve partial evidence separately.
- **Reported-only:** No estimation, allocation, reconstruction or inference from cash-flow add-backs alone; accumulated depreciation or asset-balance movements; PP&E, ROU or intangible balances; capital expenditures; asset purchases/disposals; EBITDA minus EBIT; Pretax Income; Net Income; asset-life assumptions; historical ratios; forecasts; investee statements; or unrelated/embedded expense categories without issuer-established D&A content and P&L recognition. No investee D&A gross-up.
- **Periods:** D&A is a duration metric. Preserve annual, issuer-reported standalone-quarter, YTD and other explicitly reported duration periods. YTD is not a standalone quarter. Standalone-quarter derivation and TTM construction are deferred and require separate approval.
- **Preservation:** Preserve reported signs, precision, currency, unit, scale, period boundaries, reporting scope, functional presentation, asset category/composition, recognition location and provenance. Aggregation follows issuer-supported sign conventions. Keep positive cash-flow add-backs distinct from P&L expense observations. No absolute-value conversion, implicit FX/scaling, rounding, inferred signs or silent sign conversion.
- **Evidence and revisions:** Labels, taxonomy tags, numerical matches and cash-flow add-backs alone do not establish equivalence. Preserve original observations and issuer revisions. Supersession requires compatible reporting entity/scope, period and fiscal boundaries, framework, P&L recognition, complete coverage, composition, currency, unit and scale. Functional reclassification or changes in qualifying asset mix do not alone change aggregate metric identity when the complete P&L measure remains equivalent. Changes that introduce impairment, exclude qualifying components, alter scope or otherwise change the measure require semantic review. Latest retrieval is not automatically the latest valid issuer revision.
- **Related metrics and EBITDA:** D&A is distinct from `pretaxIncome`, `incomeTaxExpense`, `netIncome`, `operatingCashFlow` and `capitalExpenditures`; none may be used to derive it. Canonical D&A eligibility is independent of EBITDA operand eligibility. Any EBITDA use additionally requires compatible Operating Income, issuer/scope/period/framework/currency/unit, evidence D&A is included in or reconciled to that Operating Income presentation, and validated positive add-back magnitude with explicit auditable sign treatment.
- **Deferred work:** No source mappings/provider integrations/XBRL or filing tags, parser/resolver, normalization/observation selection, automated aggregation, standalone-quarter derivation, TTM, EBITDA/EBIT calculations or operand selection, separate D&A/depletion/impairment metrics, cash-flow normalization, growth/forecasting, schema/database, ingestion, scoring, valuation or downstream calculations are authorized.

**Approval boundary:** This is semantic approval only. No source mappings, parser/resolver, schema, database, ingestion, calculation, scoring, valuation or implementation change is authorized.

**Approval provenance:** On 2026-12-07, the Architect submitted the revised consolidated proposal incorporating Repository Engineer Findings A–H. The Repository Engineer's second independent review found no remaining substantive blockers and recommended final user approval. The user granted final semantic approval and authorized this documentation-only update.

## Approved EBITDA (`ebitda`) semantic policy

**Status:** Final semantic approval granted by the user on 2026-12-07; Architect and independent Repository Engineer review complete; Findings A–I resolved. Documentation-only update authorized.

- **Canonical measure:** Issuer-reported, sufficiently evidenced, unadjusted EBITDA before interest, income taxes, depreciation and amortization. The label alone is insufficient. The issuer-reported value remains canonical; reconciliation establishes identity and eligibility only, never a replacement value or independent calculation.
- **Composition and adjustments:** Require issuer evidence for interest/financing treatment, income-tax expense/benefit, qualifying D&A, reporting entity, period, complete scope and any additional adjustments. Exclude discretionary/exceptional/normalization adjustments (including restructuring, stock compensation, acquisition/integration costs, impairment/write-downs, litigation/settlements and other unusual items). “Adjusted” and “Normalized” EBITDA are not canonical; “Core” qualifies only when evidenced as unadjusted. EBITDAR and segment-only EBITDA do not qualify as substitutes.
- **Scope and attribution:** Use complete consolidated reporting where required/presented; complete issuer-level reporting may qualify where no consolidation is required. Parent-only, subsidiary-only, segment-only and partial measures cannot substitute. Include continuing and discontinued operations when both form part of the complete presentation, supported by issuer evidence. Preserve NCI attribution; no silent adjustment or reallocation. No equity-accounted associate/JV gross-up.
- **D&A treatment:** EBITDA's D&A must relate to D&A included in the underlying earnings measure. Capitalized D&A not recognized in that earnings measure cannot be added back. If a reconciliation combines P&L-recognized and capitalized amounts, evidence must establish that capitalized amounts are not included as an additional add-back. Cash-flow D&A is not automatically equivalent. Depletion is not automatically included merely because it qualifies under the separate D&A metric.
- **Reported-only boundary:** No calculation or reconstruction from Net Income, Pretax Income, Operating Income, interest, tax, D&A, cash-flow add-backs, asset movements or any combination of approved metrics. The separately approved `depreciationAndAmortization` metric cannot replace or fill missing EBITDA D&A evidence. Related metrics remain distinct.
- **Preservation and revisions:** EBITDA is duration-based. Preserve annual, issuer-reported standalone-quarter, YTD and other explicit durations separately; YTD is not a standalone quarter. Preserve reported signs (including negative), precision, currency, units/scaling, fiscal boundaries, scope, attribution, composition, reconciliation and provenance. Preserve original/revised observations separately; assess revisions for scope, period, continuing/discontinued coverage, composition, adjustments, methodology and presentation compatibility. Adjusted versus unadjusted is a different measure; latest retrieval is not automatically latest valid revision.
- **Deferred:** Standalone-quarter derivation, TTM, mappings, parsers/resolvers, normalization/selection, calculations/operand selection, schema/database, ingestion, scoring, valuation and implementation require separate approval and authorization.

**Approval boundary:** Semantic approval only; no source mappings, parser/resolver, normalization, observation selection, calculation, schema/database, ingestion, scoring, valuation or implementation is authorized.

**Approval provenance:** On 2026-12-07, the Architect submitted the consolidated proposal; the Repository Engineer independently reviewed it, raised Findings A–I and approved the final consolidated revision after resolution; the user granted final semantic approval and confirmed the metric closed, then authorized this documentation-only update.


## Approved Adjusted EBITDA (`adjustedEbitda`) semantic policy

**Status:** Final semantic approval granted by the user on 2026-12-07 for Architect Revision 2. Architect proposal and independent Repository Engineer review are complete; Findings A–E are resolved and both optional refinements are incorporated. Documentation-only update authorized.

- **Canonical identity:** Issuer-reported Adjusted EBITDA retaining an identifiable underlying EBITDA construct (earnings before interest, income taxes and qualifying depreciation and amortization) and incorporating additional issuer-defined adjustments. No universal adjustment methodology or taxonomy exists. Preserve the issuer-reported value; SPDE does not endorse adjustment quality or economic justification.
- **Two-part eligibility:** First establish the underlying EBITDA measure from issuer evidence of the starting earnings measure, interest/financing, income-tax expense/benefit, qualifying D&A and their relationship to reported Adjusted EBITDA, to the extent applicable. Separately establish that additional adjustments are explicitly incorporated by the issuer, evidenced, identifiable as adjustments to that measure, attributable to the reported period/scope and do not change the underlying EBITDA construct. An issuer need not separately report standard EBITDA if the underlying construct can otherwise be established. Neither test authorizes calculation or reconstruction.
- **Adjustments:** Recurring or ordinary expenses may qualify; unusual/non-recurring status is not required. Management's label alone does not qualify an item. Restructuring, stock compensation, acquisition/integration/transaction costs, impairment, litigation, severance and other examples are not automatic eligibility categories. Preserve issuer descriptions, classifications, positive/negative signs and amounts. Do not independently select, reclassify, normalize or judge adjustments. Items not included in the underlying earnings measure, not genuinely adjustments to it, or changing its underlying construct are ineligible.
- **Labels and evidence:** Adjusted EBITDA, Core EBITDA, Normalized EBITDA, Underlying EBITDA, Recurring EBITDA and similar labels are not automatically equivalent; assess economic composition. Minimum evidence establishes issuer source, measure identity, entity/scope, period/fiscal boundaries, underlying EBITDA construct, existence/general nature of adjustments and relationship to issuer methodology. A complete numerical breakdown is not mandatory if identity and methodology are otherwise established. Incomplete reconciliations do not automatically disqualify; record missing details and never estimate or reconstruct them. Provider-calculated and analyst-created values are ineligible.
- **Reporting and reconciliation:** Financial statements and issuer-controlled supplementary reporting (including earnings releases, annual/quarterly reports and investor presentations) may qualify when identity, scope, period and methodology are established. Preserve starting measure, standard EBITDA if disclosed, individual adjustment details where available, issuer reconciliation, reported value and provenance. Reconciliation is evidence only, never a replacement calculation instruction. Conflicting issuer presentations require evidence-based resolution.
- **Separate metric identity:** `adjustedEbitda` and unadjusted `ebitda` remain distinct. Preserve both if reported; do not create one from the other, substitute, combine or reconstruct either using approved metrics. `pretaxIncome` may be a reconciliation reference only. `incomeTaxExpense`, `interestExpense`, `depreciationAndAmortization`, `operatingIncome` and other approved metrics cannot supply missing components. No provider/analyst-derived value qualifies.
- **Scope:** Use complete consolidated reporting where required/presented, or complete issuer-level reporting where no subsidiaries/consolidation requirement exists. Parent-only, subsidiary-only, segment-only and other partial-scope measures cannot replace complete scope; retain variants separately. Include continuing and discontinued operations when both form part of the complete presentation, with issuer evidence of discontinued-operation amount, period, composition, scope and relationship. No inference from other metrics. Preserve NCI basis; no independent NCI adjustment/reallocation or equity-accounted associate/JV gross-up.
- **Periods and preservation:** Duration metric. Preserve annual, issuer-reported standalone-quarter, YTD and other explicit durations separately; YTD is not standalone quarter. Standalone-quarter derivation and TTM require separate approval. Preserve reported signs (including negative), precision, currency, units/scaling, entity/scope, period/fiscal boundaries, underlying measure, adjustment descriptions/categories/amounts, attribution, methodology, reconciliation and provenance. No absolute-value conversion, implicit FX/scaling, rounding or inferred sign correction.
- **Methodology versions and revisions:** Preserve original and revised observations and their respective methodologies. Assess entity/scope, period, operations coverage, starting measure, underlying construct, adjustment composition, interest/tax/D&A treatment, attribution, currency/unit/scale and presentation. Material methodology differences create distinct observation identities or methodology versions for comparison, not a new catalog metric. Presentation-only changes do not necessarily change identity; unchanged labels do not prove continuity. Retrospective comparative values under a new methodology do not automatically supersede originals. Compatibility requires issuer evidence; latest retrieval is not automatically latest valid.
- **Comparability and deferrals:** A shared label does not establish cross-issuer comparability. No blanket industry exclusions. Adjustment-quality scoring, recurring-expense analysis and economic justification belong to separate qualitative assessment. Calculation/reconstruction, adjustment selection/normalization, universal taxonomy, TTM, standalone-quarter derivation, mappings, parsers/resolvers, source selection, normalization/observation selection, schema/database/application changes, scoring, valuation and downstream calculations remain unauthorized.

**Approval boundary:** Semantic approval and this documentation-only update do not authorize mappings, code, tests, schema/database changes, scoring, valuation or downstream calculations.

**Approval provenance:** On 2026-12-07, the Architect submitted Revision 2 addressing Repository Engineer Findings A–E and both optional refinements. The Repository Engineer's second independent review found no substantive blockers. The user granted final semantic approval and authorized documentation-only updates to this status file and the financial metric catalog decisions document.

## Approved Earnings Per Share (EPS) semantic policy

**Status:** Final semantic approval granted by the user on 2026-12-06. Architect review and independent Repository Engineer review passed. Documentation-only repository update authorized.

The canonical `eps` metric is issuer-reported earnings or loss attributable to ordinary equity holders of the relevant issuer or parent entity, and, where applicable, the relevant ordinary share class, expressed per share for a reporting period under the applicable accounting framework. EPS is not interchangeable with net income, parent-attributable net income, or earnings divided by period-end shares.

- **Complete reporting scope:** Use the issuer's complete financial reporting presentation, consolidated where consolidated statements are presented. Parent-only and segment-only EPS do not substitute. An issuer without subsidiaries or a consolidation requirement is assessed against its complete issuer-level presentation. Reporting scope is distinct from numerator attribution.
- **Numerator:** Neither consolidated net income including NCI nor net income attributable to the parent is automatically the EPS numerator. Respect preference claims, economic participation rights, participating securities and other applicable accounting allocations. Require issuer-reported EPS or sufficient issuer evidence of required allocation; do not reconstruct the numerator or allocations.
- **Canonical observations:** Basic and diluted EPS are distinct. Canonical total/complete-period EPS is the issuer-reported EPS for the complete earnings or loss presentation, whether or not labelled “total.” Continuing and discontinued EPS are separate variants and cannot substitute for complete-period EPS or be combined/reconstructed. Adjusted/non-GAAP EPS is a separate measure, with basic/diluted identity preserved.
- **Basic/diluted:** Preserve both independently even when values are equal. Never copy, infer or reconstruct missing diluted EPS from basic EPS or share counts.
- **Share classes and ADRs:** Preserve class-specific EPS where reported or required by different economic participation rights. Voting rights alone do not require separate observations when economic participation is identical. Do not duplicate a common EPS observation or assume class coverage without evidence. Keep ADR/depositary receipt EPS distinct from underlying ordinary-share EPS unless issuer evidence establishes the relationship, class, ratio and economic entitlements; numerical conversion alone is insufficient.
- **Periods:** EPS is duration-based. Preserve annual, standalone-quarter, YTD and other reported periods. YTD is not a standalone quarter; do not subtract cumulative EPS or construct TTM EPS. Any period derivation requires separate approval.
- **Revisions:** Preserve original EPS and every issuer-reported revision with links and provenance. Supersession requires compatible reporting entity, complete scope, period/fiscal boundaries, framework/presentation, share class/economic entitlement, basic/diluted basis, total/continuing/discontinued/adjusted identity and currency/denomination. The latest means the latest issuer-presented revision of the same semantic observation, not the latest retrieved record.
- **Retrospective share-unit adjustments:** An issuer-supported split, reverse split, bonus issue or similar adjustment may change per-share denomination without changing the underlying EPS measure if the share class and economic entitlement remain compatible and issuer reporting establishes the adjustment, effective date and relationship. Preserve original and revised values, denominations and provenance. Never independently convert values or assume a ratio.
- **Preservation and evidence:** Preserve sign (including valid negative EPS), precision, currency per share/receipt, denomination, units/scaling, class applicability, period and provenance. No implicit FX, scaling, rounding, absolute-value or sign conversion. Financial statements and notes are primary; earnings releases qualify only when required accounting basis, attribution, scope and identity are established. Labels or numerical matches alone are insufficient.
- **Prohibited derivations:** No calculation from net income and shares; no assumed numerator; no reconstructed allocations, diluted EPS or total EPS; no YTD subtraction, TTM, independent split adjustment, ADR ratio conversion or unsupported class allocation. Adjusted/non-GAAP EPS is never canonical.
- **Related metrics:** EPS is distinct from Consolidated Net Income, Net Income Attributable to Parent, Pretax Income, weighted-average shares and period-end shares. This approval does not alter `dilutedShareCountPremium` or any other metric.
- **Approval boundary:** This is semantic approval only. SEC/XBRL/provider mappings, source selection, normalization/observation selection, parsers/resolvers/calculations, schema/database changes, weighted-average-share mapping/calculation, EPS growth, `dilutedShareCountPremium` changes, scoring, valuation and downstream calculations remain unauthorized and require separate review and authorization.

**Approval provenance:** User final semantic approval followed Architect and Repository Engineer review on 2026-12-06. Documentation-only update separately authorized. No source mappings or implementation are authorized.

## Approved Return on Invested Capital (`returnOnInvestedCapital`) semantic policy

**Status:** Final semantic approval granted by the user on 2026-12-08 for Architect Revision 3. The Repository Engineer's fourth independent review found no substantive blockers. This entry records the approved semantic definition and documentation-only update; it does not authorize implementation.

- **Canonical identity and formula:** ROIC is a derived profitability ratio: `ROIC = NOPAT / Average Invested Capital × 100`; `NOPAT = operatingIncome - Operating Taxes`; `Average Invested Capital = (Opening Invested Capital + Closing Invested Capital) / 2`. Invested capital must be positive.
- **Numerator and tax:** Use approved `operatingIncome` plus independently evidenced operating taxes attributable to the exact same issuer/entity, consolidation scope, accounting framework/basis, period boundaries, currency/units, operating activities and continuing/discontinued-operations treatment. Complete `incomeTaxExpense` is not automatically operating tax. No generic tax rate, assumption, inference or unsupported allocation. Preserve expense/benefit signs. OCI and direct-equity tax are excluded. For financial institutions, tax attribution follows the actual classification in approved `operatingIncome`; interest-related tax is not automatically included or excluded. Approved operating-income bridge/quarter derivation lineage must be retained, but quarterly tax must independently establish standalone-quarter eligibility; no automatic YTD tax subtraction.
- **Invested capital:** Eligible operating assets less eligible operating liabilities, based on specific issuer evidence. Qualifying assets may include receivables, inventory, PP&E, identifiable operating intangibles, recognized goodwill, recognized ROU assets and other evidenced operating assets. Qualifying liabilities may include trade payables, accrued operating expenses and other evidenced operating obligations. Exclude interest-bearing debt and other financing liabilities, non-operating investments/cash, excess cash and deferred tax assets/liabilities. Deferred tax balances are categorically excluded, not netted or reconstructed. Cash/investments require evidence; mixed balances include only separately identifiable qualifying components. No estimates or arbitrary allocation. A quantifiable unresolved balance may be disregarded as immaterial only with explicit issuer reporting support; an unquantifiable potentially material balance requires withholding.
- **Goodwill, intangibles and leases:** Include qualifying recognized goodwill and operating intangible assets; no goodwill reconstruction or adjusted-capital exclusion. Recognized ROU assets are operating assets; corresponding lease liabilities are financing liabilities and excluded. Preserve the issuer's actual lease expense/operating-income presentation; do not reconstruct a depreciation/interest split or hypothetical lease adjustment. Numerator/capital compatibility must be evidenced; if it cannot be established, ROIC is unavailable. Non-capitalized lease frameworks do not permit ROU reconstruction.
- **Averaging, periods and scope:** Use the two-point average only, with exact period-opening and period-closing balances. Annual uses prior/current fiscal year-end; quarterly uses actual quarter opening and closing balances. Annual ROIC uses complete fiscal-year NOPAT; quarterly ROIC uses standalone-quarter NOPAT, reported non-annualized. No YTD quarterly numerator, annualization or TTM. Stub/non-standard periods require compatible actual boundaries. Maintain consistent entity, consolidation scope, accounting basis, discontinued-operations treatment and operating-business scope. Acquisitions, disposals and material restructurings require comparability assessment; withhold if the two-point average is not defensible. No pro forma or time-weighted reconstruction.
- **Evidence and availability:** Preserve exact operating-income observation/revision and lineage; operating-tax source/revision and attribution evidence; opening/closing balance observations; every included/excluded capital component and classification evidence; lease, goodwill, intangible, cash, investment and deferred-tax treatment; transformations/reclassifications; entity/scope/framework/currency/units/period; formula/policy version; limitations and withholding reason. Keep results from different operand revisions/classifications separately identifiable. ROIC is unavailable if operating income/tax is ineligible, capital classification is incomplete, opening/closing balances are missing or incompatible, invested capital is non-positive, lease compatibility is unresolved, or period/scope/event comparability is inadequate.
- **Exclusions:** No net income/EPS substitution, total tax substituted for operating tax, total assets minus liabilities/debt/equity denominator, arbitrary mixed-balance classification, unsupported cash/debt treatment, asymmetric lease adjustment, goodwill/intangible exclusion, reconstruction, FX conversion or unsupported normalization. ROIC is distinct from ROE, ROA, ROCE and cash-flow yield; it is not itself a valuation or investment-quality conclusion.

**Approval boundary:** Semantic approval only. Source mappings, parsers/resolvers, normalization/selection, calculation code, tests, schema/database, ingestion, scoring, valuation and downstream implementation remain unauthorized and require separate review and authorization.

**Approval provenance:** The Architect submitted Revision 3; the Repository Engineer's fourth independent review found no substantive blockers after resolution of Findings A–R. The user granted final semantic approval and separately authorized documentation-only updates to this file and `docs/financial-metric-catalog-decisions.md`.


# 26. Proposed capability: Cross-Company, Cross-Sector & Indirect Impact Intelligence

**Status:** Proposed future capability — not approved for implementation.

## 26.1 Objective

Expand SPDE's future news-analysis capabilities beyond direct company sentiment and news impact.

SPDE should eventually analyze not only what a news event means for the company directly mentioned, but also what it could imply for other companies, sectors, technologies and business models through indirect economic and competitive relationships.

Positive developments for one company or business model can create negative consequences for others, and vice versa.

The objective is to identify these relationships and potential consequences systematically.

## 26.2 Proposed analytical capabilities

### A. Direct event identification

Identify and classify relevant events from company, industry, economic, regulatory and technology news.

Examples:
- Increased capital expenditure
- New product launches
- Technology breakthroughs
- Supply shortages
- Increased or declining demand
- Regulatory changes
- Pricing changes
- Competitive wins and losses
- Mergers and acquisitions

Distinguish confirmed events from management expectations, analyst opinions, speculation and forecasts.

### B. Business relationship intelligence

Identify relationships between companies, sectors and business models, including:

- Direct competitors
- Suppliers and customers
- Substitute technologies
- Complementary technologies
- Commodity producers and consumers
- Distribution and infrastructure dependencies
- Regulatory and economic dependencies

A company may have several relationships simultaneously, including relationships with opposing economic effects.

### C. Indirect impact inference

Analyze whether an event affecting one company or sector could create positive, negative or mixed consequences for other companies or business models.

Examples:
- A competitor gaining market share may threaten another company's competitive position.
- Increased AI infrastructure spending may benefit semiconductor, memory, networking and electrical infrastructure suppliers.
- Rising memory prices may benefit memory manufacturers while pressuring hardware manufacturers' margins.
- More efficient technology may reduce costs per unit while increasing total market demand.

### D. Multi-level impact propagation

Eventually support analysis of:
- First-order impacts: direct consequences.
- Second-order impacts: consequences arising from the first-order effects.
- Third-order impacts: broader consequences across connected industries.

Propagation must be limited and evidence-based. Confidence should decrease when additional causal assumptions are required.

### E. Impact assessment records

Each inferred impact should eventually capture:

- Original event and source
- Affected company, sector or business model
- Business relationship explaining the connection
- Positive, negative or mixed direction
- Economic or competitive mechanism
- Expected time horizon
- Confidence level
- Supporting evidence
- Counterarguments and alternative explanations
- Distinction between confirmed facts and inferred conclusions

## 26.3 Important analytical safeguards

The future capability must:

1. Never assume competitor success automatically means another company's decline.
2. Distinguish market expansion from market-share redistribution.
3. Consider both unit economics and total market demand.
4. Account for positive and negative consequences affecting the same company.
5. Avoid unlimited or speculative impact propagation.
6. Prevent duplicate news events from being counted as independent evidence.
7. Distinguish fundamental business impact from stock-price and valuation impact.
8. Preserve source evidence and inference history.
9. Treat inferred consequences as hypotheses, not confirmed facts.
10. Avoid automatically generating BUY or SELL decisions.

## 26.4 Potential integration with SPDE

This capability could eventually provide additional intelligence to:

- Fundamental & Quantitative analysis
- Qualitative analysis
- Competitive advantage and competitive threat assessments
- Industry and sector outlooks
- Business-model resilience assessments
- Investment thesis monitoring

It should complement existing financial-statement analysis and news analysis rather than replace them.

## 26.5 Future architectural direction

A possible future analytical flow:

1. News and event identification.
2. Business relationship identification.
3. Direct and indirect impact inference.
4. Evidence and confidence assessment.
5. Cross-company and cross-sector impact aggregation.
6. Integration into relevant SPDE analytical categories.

The original news event, relationship evidence and derived inferences should remain separately identifiable and auditable.

## 26.6 Scope and authorization

This is a proposed future capability only.

Recording it in `docs/SPDE-PROJECT-STATUS.md` does not authorize:

- Implementation or code changes.
- Database or schema changes.
- Changes to the existing news-analysis workflow.
- Changes to scoring weights or scoring methodology.
- Changes to BUY/SELL criteria.
- Automatic portfolio actions.
- Creation of new production dependencies.

No new architecture or implementation decisions are approved at this stage.

## 26.7 Future next step

When this capability becomes a development priority, inspect the existing news-analysis architecture and prepare a separate read-only design proposal.

That proposal should explain how indirect impacts could be identified, validated, stored, updated and integrated into SPDE without introducing unsupported causal assumptions.

**The central principle: SPDE should eventually analyze not only what news says about a company, but also what that news implies about the competitive and economic environment surrounding it.**

## 27. Approved Batch 1 — Profitability and efficiency

**Status (2026-12-08):** All six metrics in Architect Consolidated Revision 2 received final user semantic approval following two independent Repository Engineer reviews. The second review found no material blockers. Their approved definitions, classifications, limitations and shared availability/provenance requirements are recorded in section 37 of `docs/financial-metric-catalog-decisions.md`.

| Metric | Classification | Semantic status |
|---|---|---|
| `returnOnAssets` | Core | Approved |
| `returnOnEquity` | Supporting | Approved |
| `grossMargin` | Core | Approved |
| `operatingMargin` | Core | Approved |
| `netMargin` | Core | Approved |
| `freeCashFlowMargin` | Supporting | Approved |

**Shared requirements:** Numerator/denominator scope and period compatibility; defensible two-point averages for ROA/ROE; complete direct and nested operand provenance; distinct applicable-unavailable, structurally-not-applicable and withheld outcomes; no unsupported reconstruction, proxy substitution or hidden normalization. Core classification does not mean universal applicability or automatic zero scoring when unavailable. Correlation among the three margin metrics must be considered in any separately authorized future scoring design.

**Governance:** Semantic approval is complete. This update is documentation-only and separately authorized by the user on 2026-12-08. Documentation does not authorize source mappings, calculations, tests, parsers/resolvers, normalization or observation selection, database/schema changes, ingestion, scoring, valuation or implementation. Those remain unauthorized and require separate approval.

## 28. Approved Batch 2 — Growth and earnings progression

**Status (2026-12-08):** Four new metrics received final user semantic approval after two independent Repository Engineer reviews. The approved definitions and limitations are recorded in section 38 of `docs/financial-metric-catalog-decisions.md`. `revenueGrowth` was already approved and remains unchanged; it was not reopened by Batch 2.

| Metric | Classification | Semantic status |
|---|---|---|
| `revenueGrowth` | Core | Previously approved; unchanged |
| `grossProfitGrowth` | Supporting | Approved |
| `operatingIncomeGrowth` | Supporting | Approved |
| `ebitdaGrowth` | Supporting | Approved |
| `dilutedEpsGrowth` | Supporting | Approved |

**Approved shared policy:** The four new metrics use conventional percentage change with a strictly positive prior-period baseline. A zero current value produces −100%; a negative current value preserves the mathematical result and is flagged as a transition into negative territory. Zero or negative prior values make conventional percentage growth unavailable. This rule does not modify the existing `revenueGrowth`, `netIncomeGrowth` or `freeCashFlowGrowth` policies.

**Periods and comparability:** Annual YoY is primary; complete standalone-quarter YoY is secondary. Sequential QoQ, TTM, CAGR and forecasts are excluded. Actual fiscal-period boundaries and durations must be compatible. No unsupported YTD-to-quarter construction is permitted.

**Approved clarifications:** EBITDA methodology continuity is assessed from issuer-reported definitions and evidence without SPDE reconstruction or reconciliation. Diluted EPS requires compatible ordinary-share identity and keeps depositary-receipt EPS distinct unless issuer evidence establishes the underlying class, ratio and economic entitlements. Issuer-supported retrospective corporate-action adjustments must preserve original/revised observations and provenance; no independent historical adjustment is permitted.

**Dependency and scoring boundary:** Supporting growth metrics are economically related and must not automatically count as independent confirmations. No scoring weights, correlation adjustments, coverage rules or confidence rules are changed.

**Governance:** Semantic approval is complete. This update is documentation-only and separately authorized by the user on 2026-12-08. It does not authorize source mappings, calculations, tests, parsers/resolvers, normalization or observation selection, database/schema changes, ingestion, scoring, valuation or implementation. Those remain unauthorized and require separate approval.

## 29. Approved Batch 3 — Liquidity and balance-sheet foundations

**Status (2026-12-08):** All eight metrics received final user semantic approval under Architect Consolidated Semantic Revision 3 after three independent Repository Engineer review rounds. The third review confirmed that the four principal Revision 2 issues were resolved and accepted the final historical-provenance safeguard for `currentLiabilities`. Classifications remain unchanged.

| Metric | Canonical key | Classification | Semantic status |
|---|---|---|---|
| Cash and Cash Equivalents | `cashAndEquivalents` | Core | Approved |
| Short-Term Investments | `shortTermInvestments` | Supporting | Approved |
| Accounts Receivable | `accountsReceivable` | Supporting | Approved |
| Inventory | `inventory` | Supporting | Approved |
| Current Assets | `currentAssets` | Core | Approved |
| Current Liabilities | `currentLiabilities` | Core | Approved |
| Borrowings | `debt` | Supporting | Approved |
| Lease Liabilities | `leaseLiabilities` | Supporting | Approved |

**Approved safeguards:** Complete reported current-asset/current-liability subtotals only; no reconstructed net receivables; explicit cash restriction and investment identity; borrowing identity distinct from `totalDebt`; lease liabilities separate and excluded from standard `totalDebt`; component preservation without implied aggregation; no current-maturity double counting; original issuer current/non-current classification and supporting reporting-date evidence retained, with later corrections/restatements represented as separate immutable revisions.

**Existing decisions preserved:** `workingCapital = currentAssets - currentLiabilities`; standard `totalDebt` excludes lease liabilities; standard `netDebt` subtracts only confirmed unrestricted cash and cash equivalents and excludes short-term investments by default.

**Governance:** Semantic approval is complete. Documentation-only updates to the proposal, decision record and this project-status file were separately authorized by the user on 2026-12-08. No source mappings, calculations, tests, parsers/resolvers, normalization or observation selection, database/schema changes, ingestion, scoring, valuation or implementation are authorized. Those require separate review and explicit authorization.

## 30. Approved Batch 4 — Liquidity and leverage

**Status (2026-12-08):** All six metrics received final user semantic approval under Architect Consolidated Semantic Revision 4 following independent Repository Engineer review. The final review issue concerning Cash Ratio component overlap was resolved. Classifications are unchanged. Approved definitions and detailed safeguards are recorded in section 40 of `docs/financial-metric-catalog-decisions.md`.

| Metric | Canonical key | Classification | Semantic status |
|---|---|---|---|
| Current Ratio | `currentRatio` | Core | Approved |
| Quick Ratio | `quickRatio` | Core | Approved |
| Cash Ratio | `cashRatio` | Supporting | Approved |
| Net Debt | `netDebt` | Core | Approved |
| Debt-to-Equity | `debtToEquity` | Supporting | Approved |
| Net Debt-to-EBITDA | `netDebtToEbitda` | Supporting | Approved |

**Key safeguards:** Complete reported balance-sheet subtotals; strict positive denominator requirements where applicable; no unsupported component reconstruction or proxy substitution; explicit cash restriction and short-term investment eligibility; cash/cash-equivalents counted once with evidence required before combining separately reported components; standard debt excludes lease liabilities and avoids current-maturity double counting; consolidated equity includes NCI; negative net debt is preserved. Net Debt-to-EBITDA requires positive eligible EBITDA and permits only the scoped, directly issuer-reported TTM EBITDA operand exception approved for this metric. A fiscal-year observation ending on the balance-sheet date is identified as a fiscal-year proxy, with actual duration and comparability limitation retained.

**Governance:** Semantic approval is complete. The user separately authorized documentation-only updates to the proposal, decision record and this project-status file on 2026-12-08. This does not authorize source mappings, calculations, tests, parsers/resolvers, normalization or observation selection, database/schema changes, ingestion, scoring, valuation or implementation. Those remain unauthorized and require separate review and explicit authorization.


## 31. Approved Batch 5 — Capital efficiency and returns

**Status (2026-12-11):** Final semantic approval is complete for Asset Turnover, Return on Capital Employed (ROCE), NOPAT Change-to-Invested Capital Change Ratio, Operating Net Working Capital, Eligible Capital Investment, Eligible Capital Consumption and Reinvestment Rate. Reinvestment Rate Revision 3 received final user semantic approval following independent Repository Engineer review and is documented in section 44 of `docs/financial-metric-catalog-decisions.md`. WACC remains deferred; EVA and ROIC–WACC Spread remain conditional. The seven Batch 5 classifications remain unchanged. Detailed definitions and limitations are recorded in sections 41–44 of `docs/financial-metric-catalog-decisions.md`.

| Metric | Canonical key | Classification | Semantic status |
|---|---|---|---|
| Asset Turnover | `assetTurnover` | Core | Approved |
| Return on Capital Employed | `returnOnCapitalEmployed` | Supporting | Approved |
| NOPAT Change-to-Invested Capital Change Ratio | `nopatChangeToInvestedCapitalChange` | Supporting | Approved |
| Reinvestment Rate | `reinvestmentRate` | Supporting | Approved |
| Weighted Average Cost of Capital | `weightedAverageCostOfCapital` | Supporting | Deferred |
| Economic Value Added | `economicValueAdded` | Supporting | Conditional |
| ROIC–WACC Spread | `roicWaccSpread` | Core | Conditional |

**Governing proposal:** Batch 5 Consolidated Revision 1, incorporating R1–R4, remains the accepted governing proposal for the other Batch 5 metrics. Asset Turnover requires exact Revenue-period opening and closing Total Assets boundaries. ROCE is governed by final approved Methodology Proposal Revision 3, which defines broad residual Capital Employed, eligible EBIT, non-operating asset/earnings compatibility, exact period boundaries and withholding conditions. NOPAT Change-to-Invested Capital Change Ratio is governed by approved Architect Revision 3: annual-only ΔNOPAT divided by the change in actual closing Invested Capital; the denominator is net capital-stock change, not capital deployed, and the ratio is descriptive rather than a realized or causal return. Reinvestment Rate is governed by approved Architect Revision 3: annual-only positive Capital Investment Magnitude less positive Capital Consumption Magnitude plus the change in Operating NWC, divided by positive annual NOPAT. Original source signs remain preserved; evidence-supported transformations are explicit, traceable and versioned. WACC/EVA methodology must explicitly resolve capital weights, financing components, rate/period conventions, capital-structure changes and capital-charge duration.

**Outstanding methodology dependencies:** (1) WACC — separate methodology proposal and approval; (2) EVA — compatible capital base, WACC period basis and capital-charge convention; and (3) ROIC–WACC Spread — compatible ROIC/WACC measurement periods and conventions. Reinvestment Rate methodology is approved and documented in section 44; implementation and production use remain unauthorized.

**Existing policy safeguards:** Previously approved metric policies remain unchanged. Capital Employed is not Invested Capital; Operating Income is not automatically EBIT; Operating Net Working Capital is not inferred from Working Capital; approved gross CapEx is not redefined as net CapEx. Approved quarterly ROIC remains non-annualized. Missing or ambiguous inputs are not zero, and unsupported reconstruction, proxies, annualization, sign manipulation, hidden normalization and unapproved period aggregation remain prohibited.

**Governance:** Semantic approval is complete for the approved Batch 5 metrics and prerequisites listed above. Documentation-only updates for Reinvestment Rate were separately authorized on 2026-12-11 and are recorded in section 34 below. No source mappings, parsers/resolvers, normalization or observation selection, calculations, tests, schema/database changes, ingestion, scoring, valuation, implementation or financial production use are authorized. Those require separate review and explicit authorization.

## 32. Approved prerequisite — Operating Net Working Capital

**Status (2026-12-11):** Operating Net Working Capital (`operatingNetWorkingCapital`) received final user semantic approval under Architect Revision 2 following independent Repository Engineer review. Classification: Supporting. The approved policy is recorded in section 42 of `docs/financial-metric-catalog-decisions.md` and summarized in section 16 of `docs/financial-metric-catalog-proposal.md`.

**Approved point-in-time formula:** `Operating Current Assets − Operating Current Liabilities`.

**Key safeguards:** Classify balances using issuer-specific evidence and economic substance, not labels or taxonomy tags alone. Require complete issuer-reported operating subtotals or complete non-overlapping component populations reconciled to the full reported current-asset/current-liability population, accounting for included, excluded, mixed/unclassified and residual balances. Preserve source signs; valid negative individual components may qualify when their meaning and classification are established. Exclude cash, short-term investments, financing balances, current tax balances by default, derivatives absent separately approved treatment, and other mixed or unclassified amounts unless the approved eligibility conditions are met. Preserve actual reporting dates, consolidated scope, framework, currency, units and provenance.

**Observation versus comparison:** A valid point-in-time balance is not automatically invalidated by an acquisition, disposal or other scope event. Such events may make a comparison between observations unsuitable and must be assessed separately. No interpolation, averaging, pro forma reconstruction or unsupported adjustment is permitted.

**Existing decisions preserved:** `workingCapital = currentAssets - currentLiabilities` remains distinct. Existing component metric policies are unchanged. Candidate concepts `operatingCurrentAssets` and `operatingCurrentLiabilities` are not separately approved metrics or mappings.

**Reinvestment Rate boundary:** At the time of this Operating Net Working Capital approval, the point-in-time prerequisite did not approve an Operating NWC change calculation or Reinvestment Rate numerator. Reinvestment Rate was subsequently separately approved under Architect Revision 3 and is recorded in section 34 of this status document and section 44 of the decision record. This does not modify the approved Operating NWC policy.

**Governance:** The user separately authorized documentation-only updates to the decision record, proposal and project-status documents on 2026-12-11. No source mappings, parsers/resolvers, normalization or observation selection, calculations, tests, schema/database changes, ingestion, scoring, valuation or implementation are authorized.


## 33. Approved prerequisites — Capital Investment and Capital Consumption

**Status (2026-12-11):** The user granted final semantic approval to Eligible Capital Investment and Eligible Capital Consumption under Architect Proposal Revision 2 following independent Repository Engineer review. The review found no material blockers. Both definitions are approved as separate prerequisites; their compatible asset population remains subject to the approved evidence and completeness requirements.

**Eligible Capital Investment:** Separately identifiable, issuer-recognized additions to eligible operating long-lived assets. Require asset identity/category, operating classification, recognition event, recognized carrying amount, period and entity scope. Eligible candidates include PP&E, operating intangibles, recognized ROU assets, qualifying natural-resource assets and other identifiable long-lived operating assets with established treatment. Exclude goodwill, assets held for sale, financial investments and other non-operating assets absent separate approval. Transfers, FX, revaluations, impairments, reclassifications, disposals and other non-addition movements are not automatically investment; capitalized borrowing costs form part of the recognized asset amount rather than a separate addition.

**Eligible Capital Consumption:** Separately evidenced subset of canonical D&A attributable to the eligible asset population, limited to P&L-recognized depreciation, amortization and depletion. No estimated allocation of combined D&A is permitted. Consumption includes eligible opening assets and eligible assets acquired during the period. It excludes goodwill and other excluded/non-operating asset consumption, impairment/reversals and disposal gains/losses. D&A capitalized into inventory or another asset is included only when recognized in P&L, consistent with the approved D&A policy.

**Accepted clarifications and compatibility:** Acquired assets require identifiable acquisition-date carrying amounts separated from goodwill/unallocated consideration; consumption includes only actual qualifying P&L expense from acquisition onward, with no pre-acquisition estimate or pro forma reconstruction. Recognized ROU additions may be paired with attributable ROU depreciation; lease liabilities, payments and interest are not substitutes. Partial evidence cannot be presented as complete when material eligible populations are missing. Assets held for sale, financial investments and other non-operating assets remain excluded absent separate approval. Preserve actual reported duration periods and boundaries; these definitions authorize no quarterly aggregation, annualization or period construction. Investment minus consumption would not equal the change in the asset base or constitute a complete asset roll-forward.

**Existing policy boundaries:** Approved capitalExpenditures, depreciationAndAmortization, operatingNetWorkingCapital, investedCapital and netOperatingProfitAfterTax policies remain unchanged. Operating Net Working Capital remains closed. These approvals do not authorize aggregation/subtraction, an Operating NWC change calculation, a combined net-reinvestment numerator, Reinvestment Rate, source mappings, calculations, tests, schema/database changes, ingestion, scoring, valuation or implementation.

**Next methodology dependency:** Reinvestment Rate Revision 3 has now received final semantic approval and is documented in section 44 of `docs/financial-metric-catalog-decisions.md`. WACC remains deferred; EVA and ROIC–WACC Spread remain conditional.

## 34. Approved Reinvestment Rate — semantic methodology

**Status (2026-12-11):** Reinvestment Rate (`reinvestmentRate`), classification Supporting, received final user semantic approval under Architect Revision 3 following independent Repository Engineer review. The Engineer found no material blockers. The approved methodology is recorded in section 44 of `docs/financial-metric-catalog-decisions.md` and summarized in section 18 of `docs/financial-metric-catalog-proposal.md`.

**Approved annual-only formula:**

`NetReinvestment = CapitalInvestmentMagnitude − CapitalConsumptionMagnitude + ChangeOperatingNWC`

`ChangeOperatingNWC = ClosingOperatingNWC − OpeningOperatingNWC`

`ReinvestmentRate = (NetReinvestment / NOPAT) × 100`

Require complete compatible annual Capital Investment and Capital Consumption flows, actual qualifying Operating NWC observations at exact opening and closing fiscal-year boundaries, and positive complete annual NOPAT for the same fiscal year. Capital Investment and Capital Consumption must be compatible by eligible asset category, operating classification, consolidated scope, accounting basis, currency, units and period. Both NWC balances must independently satisfy the approved Operating NWC policy. Missing is not zero; no quarterly aggregation, YTD substitution, TTM, annualization, interpolation or reconstruction.

Capital Investment and Capital Consumption are expressed as positive economic magnitudes for the formula, while original source observations and signs remain preserved. Evidence-supported transformations must be explicit, justified, traceable and versioned. Blanket ABS(), automatic sign reversal and inferred direction are prohibited. If orientation cannot be established, withhold the affected component and combined result.

Acquisition-related Operating NWC remains in the reported change and is separately disclosed where evidence permits. The result may include organic and acquired activity and is not purely organic. Assess material acquisitions, disposals, FX, impairments, revaluations, reclassifications and scope/accounting changes; withhold where material effects prevent defensible interpretation. Positive, zero and negative numerator outcomes are valid. Zero or negative NOPAT requires withholding the rate; very small positive NOPAT requires source-precision sensitivity assessment. The rate is not capped at 0–100%.

The measure is a methodology-defined eligible net operating reinvestment indicator, not a cash-flow ratio, realized return, discretionary capital-deployment measure, complete asset-base roll-forward or complete Invested Capital reconciliation. Capital Investment less Capital Consumption is not the change in eligible asset carrying value.

**Lineage and boundaries:** Preserve source observation/revision identifiers, original values/signs, transformation identifiers and evidence, exact periods/boundaries, opening/closing NWC observations, annual NOPAT revision, formula version, scope, currency/units, framework, calculation precision before display rounding, completeness/coverage, events, limitations and withholding reasons. Keep numerator components separately visible. Existing approved CapEx, D&A, Capital Investment, Capital Consumption, Operating NWC, Invested Capital, NOPAT, ROCE and NOPAT Change-to-Invested Capital Change Ratio policies remain unchanged.

**Governance:** The user separately authorized documentation-only updates to the decision record, metric catalog proposal and project-status document on 2026-12-11. No source mappings, parsers/resolvers, normalization or observation selection, calculations, tests, schema/database changes, ingestion, scoring, valuation, implementation or financial production use are authorized. Those require separate review and explicit authorization.

## 35. Revised Income Tax Expense (`incomeTaxExpense`) — final semantic approval

**Status (2026-12-12):** The user granted final semantic approval to the revised Income Tax Expense definition following independent Repository Engineer review. Findings D and E are resolved; no remaining substantive issues were identified. The original Income Tax Expense policy entry above records the initial approval. This section records the revised scope and supersession clarifications and points to the complete governing policy in section 45 of `docs/financial-metric-catalog-decisions.md`.

**Finding D — issuer-level scope exception:** Resolved. Where consolidated financial statements are required or presented, the complete consolidated P&L tax measure is required and parent-only reporting cannot substitute. Where the issuer has no subsidiaries and is not required to prepare consolidated statements, a complete issuer-level P&L tax measure may qualify. Segment-only and other partial reporting scopes remain ineligible.

**Finding E — revision supersession:** Resolved. Supersession follows the identity of the complete P&L measure, not whether current and deferred tax components have identical breakdowns. A change in component allocation or presentation does not by itself change canonical identity or prevent supersession when issuer evidence establishes that the complete P&L measure remains semantically equivalent. Changes to reporting scope, P&L recognition, complete operations coverage or other substantive measure identity are not ordinary revisions of the same measure.

**Preserved policy safeguards:** Only income tax recognized in P&L under the applicable accounting framework qualifies. OCI and direct-equity tax are excluded. Continuing and discontinued operations must be complete where both form part of the complete result; discontinued-operation tax is never inferred from after-tax income/loss. Current/deferred components may be aggregated only when complete, non-overlapping, compatible, P&L-recognized and reconciled or demonstrably related to the complete amount. No estimation or derivation from other metrics, tax rates, cash taxes or tax balances is permitted. Expense/benefit signs, precision, currency, units, scale, period boundaries and provenance are preserved.

**Governance:** This entry records semantic approval and the separately authorized documentation-only update. No mappings, parsers/resolvers, normalization or observation selection, calculations, tests, schema/database changes, ingestion, scoring, valuation, implementation or financial production use are authorized. Those require separate review and explicit authorization.
## 36. Approved Batch 7 — supporting derived ratios

**Status (2026-12-13):** Batch 7 is semantically and documentarily complete. All five metrics received final user semantic approval following independent Repository Engineer reviews, and the separately authorized documentation-only updates to all three governing documents are committed and verified on `main`. All five classifications are Supporting. The complete approved semantic policies are recorded in section 46 of `docs/financial-metric-catalog-decisions.md` and summarized in section 20 of `docs/financial-metric-catalog-proposal.md`.

| Metric | Canonical key | Classification | Semantic status |
|---|---|---|---|
| Interest Coverage | `interestCoverage` | Supporting | Approved |
| Dividend Payout Ratio | `dividendPayoutRatio` | Supporting | Approved |
| Capital Expenditure to Revenue | `capitalExpenditureToRevenue` | Supporting | Approved |
| Stock-Based Compensation to Revenue | `stockBasedCompensationToRevenue` | Supporting | Approved |
| Operating Cash Flow to Net Income | `operatingCashFlowToNetIncome` | Supporting | Approved |

**Core methodology safeguards:** Each ratio uses only its approved canonical operands and cannot expand an operand's scope, period, sign, aggregation, transformation or derivation policy. Interest Coverage requires evidence that Operating Income is before and does not already include the same gross Interest Expense used as its denominator. Dividend Payout Ratio is annual-only and requires eligible cash dividends with evidence-supported positive economic magnitude, non-overlapping aggregation and consolidated Net Income including NCI where applicable. Capital Expenditure to Revenue uses gross eligible PP&E cash spending and canonical Revenue; any CapEx sign treatment or standalone-quarter derivation must already be permitted by the approved CapEx policy. Stock-Based Compensation to Revenue requires a complete canonical recognized compensation-expense observation; no construction from partial functional/award components or substitution of cash-flow add-backs is permitted. Operating Cash Flow to Net Income requires complete consolidated OCF and compatible Net Income; the ratio creates no issuer-level OCF exception. Signed operands, exact period boundaries, scope, operations presentation, currency/units, source revisions, evidence, authorized transformations and formula lineage remain preserved. Missing is not zero; unsupported reconstruction, blanket ABS(), automatic reversal, hidden normalization, double counting, incompatible period mixing, annualization and TTM are prohibited unless a metric's approved policy expressly states otherwise.

**Governance and implementation boundary:** The user separately authorized documentation-only updates to the metric catalog proposal, decision record and this project-status document on 2026-12-13. This documentation phase records the five approved definitions and classifications only. No source mappings, calculations, resolver changes, schema/database changes, tests, normalization/observation selection, ingestion, scoring, valuation, application implementation or financial production use are authorized. Each requires separate review and explicit authorization.

## 37. Approved Batch 6 — reported statement metrics and catalog reconciliation

**Status (2026-12-13):** All 15 Batch 6 metrics received final user semantic approval under Architect Revision 2 on 2026-12-12, following the second independent Repository Engineer review. The review found zero material blockers. Fourteen metrics had no material blocker identified; Dividends Per Share had one accepted non-blocking clarification. The user separately authorized documentation-only updates to the three governing documents on 2026-12-13. The detailed approved semantic record is in section 47 of `docs/financial-metric-catalog-decisions.md`; the proposal catalog entries are reconciled in section 21 of `docs/financial-metric-catalog-proposal.md`.

| Metric | Canonical key | Existing catalog priority | Semantic status |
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

**Accepted Dividends Per Share clarification:** Preserve denomination currency and the specific share/instrument basis. Issuer-share amounts are not presumed equivalent to depositary-receipt or other exchange-traded-instrument amounts. Equivalence or conversion requires explicit issuer-supported evidence; missing currency or instrument basis must not be inferred.

### 37.1 Previously approved metrics restored to the proposal catalog

The following nine metrics were already semantically approved and are now represented in the proposal's primary derived-metric catalog table. This is a completeness correction, not a new semantic approval.

| Metric | Canonical key | Approved classification |
|---|---|---|
| Free Cash Flow Growth | `freeCashFlowGrowth` | Core |
| Gross Profit Growth | `grossProfitGrowth` | Supporting |
| Operating Income Growth | `operatingIncomeGrowth` | Supporting |
| EBITDA Growth | `ebitdaGrowth` | Supporting |
| Cash Ratio | `cashRatio` | Supporting |
| Asset Turnover | `assetTurnover` | Core |
| Return on Capital Employed | `returnOnCapitalEmployed` | Supporting |
| NOPAT Change-to-Invested Capital Change Ratio | `nopatChangeToInvestedCapitalChange` | Supporting |
| Reinvestment Rate | `reinvestmentRate` | Supporting |

**Batch 7 proposal reconciliation:** The proposal's derived-metric table now reflects the final approved policies for all five Batch 7 ratios, including the annual-only Dividend Payout Ratio and the approved operand, scope, period, sign and completeness safeguards. Full semantic records remain in decision record section 46 and proposal section 20.

**Preserved statuses:** WACC remains deferred; EVA and ROIC–WACC Spread remain conditional. `operatingCurrentAssets` and `operatingCurrentLiabilities` remain component concepts, not separately approved metrics. `netIncomeAttributableToParent` remains a future candidate. `leaseInclusiveTotalDebt` and `leaseInclusiveNetDebt` remain optional proposals.

**Governance boundary:** Batch 6 documentation and catalog reconciliation are complete at the documentation-governance stage only. No source mappings, calculations, resolver changes, normalization/observation selection, tests, schema/database changes, ingestion, scoring, valuation, application implementation or financial production use are authorized. Each requires separate review and explicit authorization.
