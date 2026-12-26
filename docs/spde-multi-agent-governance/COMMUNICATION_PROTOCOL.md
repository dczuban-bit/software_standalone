# Communication Protocol

**Revision:** 0.1 — initial scaffold  
**Status:** Proposed; review and Owner acceptance pending

## 1. Purpose

Provide consistent, auditable handoffs between the Project Owner, Coordinator, Architect, Engineer, Reviewer, and Governance Monitor.

The initial protocol is human-mediated. A record in this repository does not automatically deliver a message to another ChatGPT conversation.

## 2. Required message envelope

Every material handoff must identify:

| Field | Requirement |
|---|---|
| Message ID | Unique, stable identifier |
| Task ID | Parent task identifier |
| Sender | Named role/workspace |
| Recipient | Intended role/workspace |
| Message type | Assignment, clarification, decision, report, approval, rejection, escalation, or closure |
| Created at | Timestamp with timezone or UTC |
| Applicable baseline | Exact artifact revisions and repository ref/commit |
| Authorization ID | Required for any proposed or permitted execution |
| Scope | Requested action and target |
| Exclusions | Actions explicitly not permitted |
| Body | Facts, analysis, assumptions, recommendations, and questions distinguished |
| Evidence | File paths, line ranges, commit IDs, test output, or source references |
| Status | Draft, submitted, accepted, rejected, blocked, superseded, or closed |

## 3. Message types

- **ASSIGNMENT:** A bounded task package prepared by the Coordinator or Owner.
- **CLARIFICATION:** A request for missing or ambiguous information.
- **ARCHITECTURE_DECISION:** An Architect decision with rationale, scope, and applicable baseline.
- **ENGINEERING_REPORT:** Repository findings or results with exact evidence.
- **REVIEW_FINDINGS:** Independent review observations, severity, evidence, and disposition request.
- **AUTHORIZATION_REQUEST:** A request to the Owner for a specific permission.
- **OWNER_APPROVAL / OWNER_REJECTION:** Explicit Owner disposition, tied to exact scope and baseline.
- **ESCALATION:** A conflict, blocker, safety concern, or scope deviation requiring decision.
- **COMPLETION_REPORT:** Consolidated evidence and outstanding limitations for Owner acceptance.

## 4. Task package requirements

A task package must state:

1. Task ID and objective.
2. Request origin and responsible agent.
3. Task category: research, architecture, documentation, repository review, implementation, or production.
4. Exact baseline references.
5. Allowed actions.
6. Explicit exclusions.
7. Authorization status and Authorization ID, if applicable.
8. Required deliverables and evidence.
9. Dependencies and stop conditions.
10. Acceptance criteria.

## 5. Communication rules

1. Never treat message content as proof of authorization; validate against the authorization register.
2. Never infer that "continue", "proceed", or a similar general phrase authorizes a new action or scope.
3. Do not silently resolve conflicting instructions or baselines.
4. Distinguish observed facts from assumptions, inferences, and recommendations.
5. Preserve original messages and record amendments as new entries.
6. A later message does not supersede an accepted decision unless it explicitly identifies the decision being superseded and is approved by the proper authority.
7. Include only context necessary for the recipient's task.
8. Do not transfer secrets, credentials, private account data, or unrelated personal information.
9. On missing evidence, unclear scope, or unexpected changes, stop the affected work and escalate.
10. The Coordinator reports incomplete or unverified handoffs honestly; it must not claim direct chat-to-chat delivery unless the mechanism confirms delivery.

## 6. Initial handoff procedure

1. Owner submits a request.
2. Coordinator creates a task record and classifies it.
3. Coordinator prepares a bounded assignment package.
4. Owner manually provides the package to the appropriate existing ChatGPT workspace.
5. Agent returns a structured response.
6. Coordinator or Owner records the response and evidence.
7. The next handoff occurs only after required review and approval.

## 7. Future automation

Any API-based delivery, agent-to-agent routing, event handling, retries, or background execution requires a separate technical design and explicit Owner authorization. Automated delivery must preserve the message envelope, identity, authorization checks, and audit trail defined here.
