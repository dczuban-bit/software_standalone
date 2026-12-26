# Baseline, Open Decisions, and Roadmap

**Revision:** 0.1 — initial scaffold  
**Status:** Proposed; review and Owner acceptance pending

## 1. Purpose

Record the relationship between this separate coordination initiative and the existing SPDE project, while preventing unverified repository state from being presented as an accepted architecture baseline.

## 2. Existing SPDE governance references

The following are the governing references supplied by the established SPDE project context and must be checked against the exact source artifacts before this multi-agent contract is frozen:

- Consolidated Architecture Contract, Part 2 Revision 1.5.1 — Architect-accepted.
- Section 25 Replacement Register Revision 1.2.2 — accepted traceability baseline.
- Historical provenance limitations for the reconstructed Part 2 source remain disclosed.
- Part 3 remains deferred.
- No contract-freeze review or implementation authorization is implied by this initiative.

These references are recorded as project-context references, not as proof that the corresponding full artifacts are present in this repository revision.

## 3. Repository baseline observed while creating this scaffold

- Repository: dczuban-bit/software_standalone
- Default branch: main
- Observed main commit: 925e22d16bf8c8d63dfab8b5f1c6da0c1f335d44
- Observed project status file: docs/SPDE-PROJECT-STATUS.md
- Observed repository instruction file: AGENTS.md

The repository commit and the architecture references above are distinct forms of evidence. The repository must be refreshed and reconciled with the latest project artifacts before any contract is declared frozen or implementation-ready. Do not assume that this observed commit contains later conversation-accepted architecture revisions.

## 4. Initial decisions recorded

| ID | Decision | Current status |
|---|---|---|
| MAD-01 | Use a hybrid architecture | Owner-selected direction |
| MAD-02 | Require Owner approval for material changes and execution | Owner-selected control model |
| MAD-03 | Begin with shared GitHub records and human-mediated handoffs | Recommended initial operating model; acceptance pending |
| MAD-04 | Preserve existing Architect and Engineer ChatGPT conversations | Proposed |
| MAD-05 | Defer API-based agent automation | Proposed |
| MAD-06 | Keep orchestration separate from the SPDE financial engine | Mandatory boundary |

## 5. Open design decisions

1. Whether the Coordinator may perform routine administrative record updates without per-action Owner approval.
2. Whether the initial Independent Reviewer is an existing review conversation or a separately configured agent.
3. Which GitHub record mechanism is preferred: Markdown files, issues/PRs, or a limited combination.
4. How Owner approval evidence is represented and verified.
5. What exact technical controls are required before any API agent or write-capable tool is enabled.
6. Whether a dedicated repository is preferable to a clearly isolated folder in the existing repository.
7. How the system handles retention, access, backups, and sensitive project information.

## 6. Proposed roadmap

| Phase | Deliverable | Gate |
|---|---|---|
| 0 | Initial structure and governance scaffold | Owner review |
| 1 | Architect review | Findings recorded |
| 2 | Engineer feasibility review (read-only) | Findings recorded |
| 3 | Consolidated governance/orchestration contract | Owner acceptance |
| 4 | Shared register operating procedure | Separate Owner authorization |
| 5 | Human-mediated pilot | Explicit pilot authorization |
| 6 | API automation technical design | Separate architecture approval |
| 7 | Non-production prototype | Separate implementation authorization |
| 8 | Security, failure, and acceptance testing | Owner acceptance |
| 9 | Controlled operational use | Separate Owner authorization |

## 7. Explicit exclusions

This scaffold does not authorize:

- Changes to SPDE engine source code, financial scoring, normalization, data mappings, or portfolio rules.
- Changes to database schemas, migrations, database contents, tests, or production configuration.
- Contract freeze, Part 3 drafting, or promotion of any architecture baseline.
- API-agent creation, API expenditure, background execution, automated repository writes, or credential provisioning.
- Direct modification of existing accepted SPDE architecture artifacts.
- Automatic production deployment or financial-production decisions.

## 8. Next action

Request independent review of this scaffold by the existing SPDE Architect and Repository Engineer. Their review must be read-only and must identify omissions, conflicts with existing governance, repository placement concerns, and technical feasibility. Record findings before revising or accepting this contract.
