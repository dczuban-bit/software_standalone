# Agent Authority Matrix

**Revision:** 0.1 — initial scaffold  
**Status:** Proposed; review and Owner acceptance pending

## 1. Authority model

The matrix describes proposed responsibilities. It does not itself grant technical access or operational permission. All execution remains subject to a task-specific authorization record.

| Activity | Owner | Architect | Engineer | Coordinator | Reviewer | Governance Monitor |
|---|---|---|---|---|---|---|
| Set project scope | Approves | Recommends | Recommends | No | No | Checks |
| Propose architecture | May | Yes | May identify issues | No | May challenge | No |
| Accept material architecture | Yes | Only within explicit delegation | No | No | No | Checks evidence |
| Inspect repository | May | May | Yes | No | May | No |
| Propose implementation | May | May | Yes | No | May identify gaps | No |
| Authorize implementation | Yes | No | No | No | No | Verifies record |
| Execute authorized implementation | May | No | Yes, within scope | No | No | Monitors compliance |
| Prepare/reroute task package | May | May clarify | May clarify | Yes | No | Checks completeness |
| Execute independent review | May | No | No | No | Yes | No |
| Approve production activation | Yes | No | No | No | No | Verifies gate |
| Change agent permissions | Yes | No | No | No | No | Checks |
| Revoke authorization | Yes | No | No | No | No | Enforces recorded status |

## 2. Delegation constraints

1. Delegation must be explicit, written, task-specific, and revocable.
2. Delegation must identify the permitted action, target, applicable baseline, exclusions, and expiry/closure condition.
3. A role description, task assignment, recommendation, or architectural decision is not an execution authorization.
4. The Coordinator may perform only administrative record and routing actions that are separately approved as part of the operating model.
5. The Reviewer cannot approve its own work or substitute its review for Owner acceptance.
6. The Governance Monitor cannot create or amend authorization.
7. If an agent receives conflicting instructions, the more permissive instruction must not be followed; the task is paused and escalated.

## 3. Separation requirements

- The Architect owns architectural analysis and decisions within delegated authority.
- The Engineer owns repository findings and authorized technical execution.
- The Coordinator owns workflow integrity, not project decisions.
- The Reviewer owns independent challenge and evidence assessment.
- The Owner retains reserved approvals and final acceptance.

## 4. Technical enforcement note

A written matrix alone cannot technically prevent unauthorized actions. Before API or tool automation is introduced, the implementation design must specify enforceable permission checks, credential separation, tool allowlists, approval gates, audit records, and failure behavior. Until then, the initial human-mediated workflow relies on explicit task instructions and Owner review.
