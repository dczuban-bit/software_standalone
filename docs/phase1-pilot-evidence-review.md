# Phase 1 Pilot Evidence Review

**Review date:** 2026-12-04

**Status:** Stage 1 evidence review; no production mappings approved

## Scope and method

Reviewed the approved Apple, Microsoft and Walmart Q1–Q3 and annual filings (12 accessions total), their SEC submissions metadata, and the issuers' SEC Company Facts responses. For each filing, current-report-period candidate observations were compared with Inline XBRL facts by taxonomy concept, unit, context period and value after applying the Inline XBRL scale. Each candidate observation listed below had at least one filing-fact match; where a concept/period/unit/value match was not unique, all observed contexts remain candidates.

This was a one-off, read-only evidence extraction using the existing SEC user-agent configuration and built-in runtime facilities. It is not a reusable XBRL parser or context resolver. The review does not adjudicate production scope, map a concept, change selection behavior, or validate every comparative fact in each filing.

In the tables, monetary amounts are shown in USD millions for readability; the underlying Company Facts unit is USD. EPS is USD per share. For 10-Q duration facts, `YTD / quarter` shows both values when both were reported; otherwise the available value is marked `YTD` or `Q1`. Assets are instant values at period end. `NetIncomeLoss` is identified as the SEC taxonomy's parent-attributable concept; Walmart also reports `ProfitLoss`, which includes noncontrolling interest.

## Filing-period evidence

### Apple

| Filing and period end | Revenue | Net income (`NetIncomeLoss`) | Basic / diluted EPS | Operating cash flow | Capex | Assets |
|---|---:|---:|---:|---:|---:|---:|
| [10-Q, 2025-12-27](https://www.sec.gov/Archives/edgar/data/320193/000032019326000006/aapl-20251227.htm) | 143,756 Q1 | 42,097 Q1 | 2.85 / 2.84 Q1 | 53,925 Q1 | 2,373 Q1 | 379,297 |
| [10-Q, 2026-03-28](https://www.sec.gov/Archives/edgar/data/320193/000032019326000013/aapl-20260328.htm) | 254,940 / 111,184 | 71,675 / 29,578 | 4.87 / 4.85 YTD; 2.02 / 2.01 quarter | 82,627 YTD | 4,344 YTD | 371,082 |
| [10-Q, 2026-06-27](https://www.sec.gov/Archives/edgar/data/320193/000032019326000020/aapl-20260627.htm) | 364,357 / 109,417 | 101,464 / 29,789 | 6.91 / 6.88 YTD; 2.03 / 2.02 quarter | 116,996 YTD | 6,799 YTD | 383,266 |
| [10-K, 2026-09-26](https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/aapl-20260926.htm) | 478,834 FY | 132,175 FY | 9.01 / 8.98 FY | 145,097 FY | 9,041 FY | 404,548 |

### Microsoft

| Filing and period end | Revenue | Net income (`NetIncomeLoss`) | Basic / diluted EPS | Operating cash flow | Capex | Assets |
|---|---:|---:|---:|---:|---:|---:|
| [10-Q, 2025-09-30](https://www.sec.gov/Archives/edgar/data/789019/000119312525256321/msft-20250930.htm) | 77,673 Q1 | 27,747 Q1 | 3.73 / 3.72 Q1 | 45,057 Q1 | 19,394 Q1 | 636,351 |
| [10-Q, 2025-12-31](https://www.sec.gov/Archives/edgar/data/789019/000119312526027207/msft-20251231.htm) | 158,946 / 81,273 | 66,205 / 38,458 | 8.91 / 8.87 YTD; 5.18 / 5.16 quarter | 80,815 / 35,758 | 49,270 / 29,876 | 665,302 |
| [10-Q, 2026-03-31](https://www.sec.gov/Archives/edgar/data/789019/000119312526191507/msft-20260331.htm) | 241,832 / 82,886 | 97,983 / 31,778 | 13.19 / 13.14 YTD; 4.28 / 4.27 quarter | 127,494 / 46,679 | 80,146 / 30,876 | 694,228 |
| [10-K, 2026-06-30](https://www.sec.gov/Archives/edgar/data/789019/000119312526323660/msft-20260630.htm) | 331,839 FY | 133,749 FY | 18.00 / 17.95 FY | 182,935 FY | 115,948 FY | 758,376 |

### Walmart

Revenue is shown as `net sales / total revenues` (`RevenueFromContractWithCustomerExcludingAssessedTax` / `Revenues`). Net income is shown as `parent-attributable / including noncontrolling interest` (`NetIncomeLoss` / `ProfitLoss`). For 10-Qs, paired numbers are `YTD / quarter` for each concept.

| Filing and period end | Revenue | Net income | Basic / diluted EPS | Operating cash flow | Capex | Assets |
|---|---:|---:|---:|---:|---:|---:|
| [10-Q, 2026-04-30](https://www.sec.gov/Archives/edgar/data/104169/000010416926000102/wmt-20260430.htm) | 175,684 / 177,751 Q1 | 5,330 / 5,490 Q1 | 0.67 / 0.67 Q1 | 4,738 Q1 | 6,684 Q1 | 289,607 |
| [10-Q, 2026-07-31](https://www.sec.gov/Archives/edgar/data/104169/000010416926000154/wmt-20260731.htm) | 361,784 / 186,100; 365,688 / 187,937 | 11,696 / 6,366; 12,019 / 6,529 | 1.47 / 1.46 YTD; 0.80 / 0.80 quarter | 19,710 YTD | 14,181 YTD | 293,914 |
| [10-Q, 2026-10-31](https://www.sec.gov/Archives/edgar/data/104169/000010416926000174/wmt-20261031.htm) | 548,541 / 186,757; 554,523 / 188,835 | 16,641 / 4,945; 17,114 / 5,095 | 2.09 / 2.09 YTD; 0.62 / 0.62 quarter | 29,436 YTD | 22,621 YTD | 311,615 |
| [10-K, 2026-01-31](https://www.sec.gov/Archives/edgar/data/104169/000010416926000055/wmt-20260131.htm) | 706,413 / 713,163 FY | 21,893 / 22,270 FY | 2.74 / 2.73 FY | 41,565 FY | 26,642 FY | 284,668 |

For Microsoft Q2/Q3 and Walmart Q2/Q3, the `YTD / quarter` ordering in revenue and net income follows the two concepts in the column note above. Walmart's two revenue and two net-income values are separate concepts, not YTD/quarter pairs in the Q1 or annual rows.

## Concept and filing findings

| Candidate | SEC concept label and filing evidence | Finding |
|---|---|---|
| `revenue` | `RevenueFromContractWithCustomerExcludingAssessedTax` is labelled “Revenue from Contract with Customer, Excluding Assessed Tax.” Walmart also reports `Revenues` (“Revenues”); its filing labels the rows “Net sales” and “Total revenues.” | Walmart's concepts differ materially: FY2026 reports USD 706.413B net sales versus USD 713.163B total revenues; Q1 reports USD 175.684B versus USD 177.751B. The existing mapping priority cannot establish that these are equivalent. Canonical revenue semantics and source-concept handling remain unresolved for production mapping. |
| total `netIncome` | `NetIncomeLoss` is labelled “Net Income (Loss) Attributable to Parent.” `ProfitLoss` is labelled “Net Income (Loss), Including Portion Attributable to Noncontrolling Interest.” Walmart's filing labels the corresponding rows “Consolidated net income attributable to Walmart” and “Consolidated net income.” | The values differ in Walmart (FY2026 USD 21.893B versus USD 22.270B; Q1 USD 5.330B versus USD 5.490B). The pilot therefore disproves treating the concepts as interchangeable for total net income. Existing priority favors `NetIncomeLoss`; do not rely on it to select total net income. Apple/Microsoft `NetIncomeLoss` observations do not establish that the concept is universally equivalent to total net income. |
| basic and diluted `eps` | `EarningsPerShareBasic` and `EarningsPerShareDiluted`; unit `USD/shares`. | Both are present as duration facts. Q2/Q3 filings include YTD and standalone-quarter EPS. Keep basic and diluted distinct and do not add EPS across periods. |
| `operatingCashFlow` | `NetCashProvidedByUsedInOperatingActivities`; unit `USD`, duration. Filing captions vary (for example, “Cash generated by operating activities,” “Net cash from operations” and “Net cash provided by operating activities”). | Values exist across the cohort. Apple and Walmart Q2/Q3 observations inspected here are cumulative YTD; Microsoft has both YTD and standalone-quarter facts. A quarter cannot be inferred merely from a Q2/Q3 filing or `fp`; use actual period boundaries. |
| `capitalExpenditure` | `PaymentsToAcquirePropertyPlantAndEquipment`; unit `USD`, duration. | This is specifically payments for property, plant and equipment; it does not by itself prove coverage of every possible capital-spending category. Company Facts values inspected are positive while statement presentation may show the outflow in parentheses. Preserve source values/signs; do not infer a sign transform from typography or silently apply `abs()`. |
| `totalAssets` | `Assets`; unit `USD`, instant. | Current period-end observations are available. Confirm the instant context and filing location; do not treat it as a duration fact. |

The reported `fy`/`fp`, actual context dates, filing accession and `frame` are distinct source fields. For example, Apple's FY2026 fact has dates 2025-09-28 through 2026-09-26 and SEC `frame=CY2026`. The frame must not override the actual fiscal period. Apple's, Microsoft's and Walmart's fiscal year ends are not the same; fiscal periods must come from the filed dates and filing metadata, not calendar assumptions.

## Context, scope and sign evidence

The Apple fixture in [apple-fy2026-xbrl-context-fixture.json](./apple-fy2026-xbrl-context-fixture.json) records the exact Company Facts observation and two same-value Inline XBRL facts in contexts `c-1` and `c-33`, including their entity, dates, dimensions, unit references and statement-row locations. Both match concept, unit, dates and scaled value; only filing-context evidence distinguishes the primary statement fact from the retained-earnings roll-forward fact. Company Facts does not identify which Inline context supplied its observation.

The same Apple filing contains another exact context collision: the concept `RevenueFromContractWithCustomerExcludingAssessedTax` reports USD 82.378B for the same duration in `c-152` (Greater China operating-segment context) and `c-171` (China geographic context). Their filing rows and raw contexts are also captured in the fixture. Numeric equality cannot distinguish these dimensions, and neither context is a Company Facts consolidated observation.

Segment and geographic contexts are present in the pilot filings. No positively established parent-only financial-statement context was identified. A `ParentMember` in an equity-component context is attribution evidence, not proof of a parent-only statement; the Walmart example is in an equity roll-forward. This pilot therefore does not supply a validated parent-only example. Neither dimension names nor the Company Facts entity-wide applicability guarantee independently establish consolidated scope. Keep scope unknown unless filing evidence supports a specific assessment.

All 12 approved accessions are ordinary `10-Q`/`10-K` filings; this cohort does not test `/A` amendments or filing/restatement precedence. Conflicting candidates and missing context attribution must remain visible and unselected.

## Implementation gate and limitations

Stage 1 has produced reproducible evidence, but it does not authorize implementation. Before a production mapping can use the conflicting Walmart facts, the approved policy must be applied to explicit semantic definitions for canonical revenue and total net income. The current ranked mapping behavior is not repaired here. A general context resolver, parser dependency, registry change, or database work remains outside this authorization.

Other validation still required before accepting any individual mapping:

- Review the applicable taxonomy-version definitions and filing presentation for each source concept, including the scope of PP&E-only capex and OCF line-item composition.
- Preserve and resolve actual context references before assigning canonical scope; keep unresolved and duplicate contexts.
- Confirm every transformation and period derivation against raw reported values, with no silent sign changes and no conversion of cumulative facts into quarters unless periods are compatible and the policy permits it.
- Expand the fixture set for amendments/restatements and a positively identified parent-only case if a suitable accession is found. The approved 12 filings provide no amendment/restatement example and no validated parent-only example.

No IFRS validation, Canadian-provider work, FX conversion, TTM, ROIC, valuation, scoring or cross-metric calculation was performed.
