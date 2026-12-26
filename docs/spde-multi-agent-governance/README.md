# SPDE Multi-Agent Governance and Orchestration

**Status:** Initial documentation scaffold — proposed, not operational  
**Owner-selected direction:** Hybrid communication model  
**Control model:** Explicit Project Owner approval for material changes and execution  
**Implementation status:** Not authorized

## Purpose

Establish a separately governed coordination layer for the existing SPDE Architect and Repository Engineer workspaces. The initial model uses version-controlled shared records and human-mediated handoffs. API-based agent automation is a future option, not part of this scaffold.

This folder is separate from the SPDE financial engine. It does not define or modify financial scoring, financial normalization, portfolio decisions, production data flows, or the accepted SPDE architecture.

## Contents

- [Governance charter](GOVERNANCE_CHARTER.md)
- [Agent authority matrix](AGENT_AUTHORITY_MATRIX.md)
- [Communication protocol](COMMUNICATION_PROTOCOL.md)
- [Authorization policy](AUTHORIZATION_POLICY.md)
- [Registers and record templates](REGISTERS/README.md)
- [Baseline and roadmap](BASELINE_AND_ROADMAP.md)

## Operating assumptions

1. The Project Owner retains final project authority.
2. The existing Architect and Engineer ChatGPT conversations remain the initial primary workspaces.
3. A Coordinator organizes assignments, handoffs, and status; it does not approve architecture or implementation.
4. Shared GitHub records provide durable continuity. They do not create direct chat-to-chat communication.
5. Every material action must be traceable to a task, applicable baseline, and authorization.
6. Unclear, missing, expired, or conflicting authorization means stop and escalate.
7. No API agents, executable orchestration, repository automation, application code, schema, migrations, database changes, or production actions are included.

## Current maturity

This is a structural scaffold, not a frozen contract. The documents identify the proposed control model and open decisions. They require independent Architect and Engineer review and Project Owner acceptance before being treated as an operational governance standard.
