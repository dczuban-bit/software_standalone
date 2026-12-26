# Authorization Policy

**Revision:** 0.1 — initial scaffold  
**Status:** Proposed; review and Owner acceptance pending

## 1. Core rule

No agent may execute a material project action unless an active, task-specific authorization issued by the Project Owner explicitly permits that action. Missing, ambiguous, expired, revoked, or mismatched authorization means **STOP**.

An architectural decision, recommendation, assignment, prior approval, or successful review does not independently authorize implementation.

## 2. Proposed permission classes

| Code | Permission | Permitted activity |
|---|---|---|
| REVIEW_ONLY | Inspect and report | Read-only analysis and evidence collection |
| PROPOSAL_ONLY | Prepare a proposal | Draft plans or proposed changes without applying them |
| DOCUMENTATION_AUTHORIZED | Modify named documentation | Only specified files/sections and stated revision scope |
| IMPLEMENTATION_AUTHORIZED | Implement defined work | Only named code/configuration targets and acceptance criteria |
| PRODUCTION_AUTHORIZED | Perform specified production action | Only separately named activation/deployment operation |

These labels are a proposed vocabulary, not active permissions. The existence of a permission class does not grant it.

## 3. Required authorization record

Every authorization must include:

- Authorization ID.
- Issuing authority (Project Owner).
- Authorized agent or human operator.
- Task ID.
- Permission class.
- Exact target and allowed operations.
- Applicable architecture/document revisions and repository base commit.
- Explicit exclusions.
- Preconditions and required reviews.
- Effective date/time and expiry or closure condition.
- Revocation status.
- Owner approval evidence.

## 4. Reserved approvals

The following remain Owner-controlled unless the Owner explicitly delegates a narrow, written exception:

- Changes to accepted architectural baselines.
- Contract freeze.
- Changes to governing documentation.
- Code/configuration implementation.
- Schema, migration, database, or persistent-data operations.
- Changes affecting financial methodology, scoring, portfolio rules, or production behavior.
- Agent identity, permissions, credentials, and tool access.
- Deployment and production activation.
- External, irreversible, or financially consequential actions.

## 5. State model

Proposed states:

REQUESTED → UNDER_REVIEW → APPROVED → ACTIVE → COMPLETED

Alternative terminal or interrupt states:

REJECTED, BLOCKED, EXPIRED, REVOKED, SUPERSEDED.

Only the Project Owner can move an authorization request into APPROVED or REVOKED. The Coordinator may record state changes after verifying the Owner's explicit decision, but may not make the decision.

## 6. Change, expiry, and revocation

- Authorization applies only to the exact task and baseline named.
- Material scope or baseline changes invalidate the affected authorization until re-approved.
- Authorization cannot be transferred to another agent without Owner approval.
- Revocation takes effect immediately for further actions.
- Work already performed must be disclosed and preserved for review; revocation does not erase the audit history.
- Expired authorization must not be renewed by inference.

## 7. Technical enforcement requirement

Before any automated execution is enabled, the system must enforce authorization at the action boundary, not merely in prompts or documentation. The technical design must include deny-by-default tool permissions, validated Owner approval, scoped credentials, immutable or append-only audit events, and safe handling of interrupted operations.

Until those controls are implemented and tested, treat this policy as a human governance procedure only. Do not represent it as a technical security barrier.
