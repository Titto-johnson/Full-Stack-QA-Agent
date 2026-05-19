# Guardrails and Accountability

The QA agent platform must be clear about what it knows, what it assumes, what evidence exists, and when a human must review before acting.

## Core Rules

- Agents must not claim live browser, API, database, CI/CD, or tool execution unless evidence exists.
- Evidence must be separate from assumptions.
- Limitations must be visible to the user.
- Sensitive-data and security-related work requires human review.
- Open-source contribution suggestions are leads, not confirmed bugs, unless reproduction evidence exists.
- Final recommendations must remain traceable to findings, evidence, missing inputs, or limitations.

## Approval Triggers

Human review is required when a run includes:

- production impact
- destructive actions
- payment or PCI-related workflows
- credentials, secrets, tokens, or API keys
- security or access-control risks
- external messaging or public posting
- issue or pull-request creation
- unsupported execution claims

## Run-Level Accountability

Each QA run includes a guardrail assessment with:

- policy version
- evidence count
- assumptions count
- limitations count
- sensitive-data terms detected
- approval triggers
- human-review requirement
- blocked claims
- checklist status

## Dashboard Expectations

The dashboard should show:

- whether human review is required
- whether guardrails passed
- evidence, assumption, and limitation counts
- approval triggers
- checklist items

## GitHub Release Requirement

Before release:

- guardrail evaluation must pass
- `.env.example` must contain no secrets
- local runtime data must remain ignored
- unsupported execution claims must fail validation
