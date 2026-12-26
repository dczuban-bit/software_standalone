# Shared Registers

**Revision:** 0.1 — initial scaffold  
**Status:** Proposed; schemas and operating procedures require review

The registers are the proposed durable coordination record. Initially they may be maintained as Markdown files or GitHub issues/PRs. No database, application, bot, or automated synchronization is created by this scaffold.

## Register set

| Register | Purpose | Suggested record key |
|---|---|---|
| Task register | Requests, assignments, dependencies, status | TASK-YYYY-NNNN |
| Decision register | Decisions, rationale, authority, supersession | DEC-YYYY-NNNN |
| Authorization register | Owner-issued permissions and revocations | AUTH-YYYY-NNNN |
| Artifact register | Exact document revisions, commits, and status | ART-YYYY-NNNN |
| Review register | Independent findings and dispositions | REV-YYYY-NNNN |
| Communication log | Material handoffs and message provenance | MSG-YYYY-NNNN |

## Task record template

- **Task ID:**
- **Title:**
- **Request origin:**
- **Category:**
- **Created at:**
- **Owner:**
- **Assigned agent:**
- **Applicable baselines:**
- **Objective:**
- **Allowed actions:**
- **Explicit exclusions:**
- **Authorization ID / status:**
- **Dependencies:**
- **Acceptance criteria:**
- **Evidence / deliverables:**
- **Status:**
- **Review outcome:**
- **Owner disposition:**
- **Closure date:**

## Decision record template

- **Decision ID:**
- **Title:**
- **Decision authority:**
- **Status:** Proposed / accepted / rejected / superseded
- **Decision date:**
- **Question:**
- **Options considered:**
- **Decision and rationale:**
- **Affected artifacts:**
- **Scope and exclusions:**
- **Evidence / provenance:**
- **Owner approval reference, if required:**
- **Supersedes / superseded by:**

## Authorization record template

- **Authorization ID:**
- **Owner approval evidence:**
- **Authorized agent/operator:**
- **Task ID:**
- **Permission class:**
- **Exact allowed actions and targets:**
- **Applicable baseline:**
- **Explicit exclusions:**
- **Preconditions / required reviews:**
- **Effective time:**
- **Expiry / closure condition:**
- **Status:** Requested / approved / active / completed / rejected / blocked / expired / revoked
- **Revocation or supersession reference:**

## Artifact record template

- **Artifact ID:**
- **Title:**
- **Path or URL:**
- **Revision/version:**
- **Status:**
- **Source commit / branch:**
- **Author / responsible agent:**
- **Acceptance authority and evidence:**
- **Supersedes / superseded by:**
- **Known provenance limitations:**

## Review record template

- **Review ID:**
- **Task ID:**
- **Reviewer:**
- **Independence statement:**
- **Reviewed baseline:**
- **Scope:**
- **Findings with severity and evidence:**
- **Unresolved questions:**
- **Disposition requested:**
- **Owner acceptance:**

## Communication record template

- **Message ID:**
- **Task ID:**
- **Sender / recipient:**
- **Message type:**
- **Timestamp:**
- **Baseline:**
- **Authorization ID:**
- **Summary:**
- **Evidence / source message reference:**
- **Delivery method and confirmation:**
- **Status:**

## Record integrity

Accepted records must not be silently overwritten. Corrections, amendments, and supersession must create new traceable entries. Never store API keys, passwords, tokens, private account identifiers, or unrelated personal data in these registers.
