# Industry Standards Mapping

This document maps the Full Stack QA agent platform to current QA, software quality, AI governance, and LLM security practices.

## Why This Exists

The platform should not be just a collection of prompts. It should be built like a serious QA system with traceability, testing discipline, governance, security controls, and evaluation.

## QA and Software Testing Standards

### ISTQB CTFL

Relevant platform alignment:

- Test basis analysis.
- Requirement traceability.
- Test design techniques.
- Defect reporting.
- Risk-based testing.
- Static and dynamic testing.
- Agile testing collaboration.

How we apply it:

- Requirement QA Agent checks ambiguity, acceptance criteria, and testability.
- UI, API, Database, Security, Performance, and Release agents generate category-specific test cases.
- Review Board checks coverage, severity, risk, and release readiness.

### ISO/IEC/IEEE 29119

Relevant platform alignment:

- Test process definition.
- Test documentation.
- Test techniques.
- Test execution and reporting.
- Test management.

How we apply it:

- Standard agent contract defines consistent test artifacts.
- QA run state stores execution records.
- Review Board produces structured test summaries and recommendations.
- Evidence store captures tool outputs and supporting observations.

### ISO/IEC 25010

Relevant platform alignment:

- Functional suitability.
- Performance efficiency.
- Compatibility.
- Usability.
- Reliability.
- Security.
- Maintainability.
- Portability.

How we apply it:

- QA agents are mapped to product quality characteristics.
- Performance QA Agent covers performance efficiency and reliability.
- Security QA Agent covers security.
- UI QA Agent covers usability and compatibility.
- Automation QA Agent and Review Board support maintainability of test coverage.

## AI Governance Standards

### NIST AI Risk Management Framework

Relevant platform alignment:

- Govern AI behavior.
- Map risks and context.
- Measure model and system quality.
- Manage risks through controls and monitoring.

How we apply it:

- Platform criteria include governance, evaluation, memory/state, and guardrails.
- Every agent output must identify assumptions and missing inputs.
- Review Board must produce traceable recommendations.
- Evaluation fixtures measure quality and risk detection.

### ISO/IEC 42001

Relevant platform alignment:

- AI management system.
- Lifecycle governance.
- Accountability.
- Documentation.
- Continuous improvement.

How we apply it:

- Agent prompts are versioned and reviewable.
- Agent outputs are auditable.
- Human feedback becomes tuning input.
- Guardrails define approval and accountability requirements.

## LLM and Agent Security

### OWASP Top 10 for LLM Applications

Relevant platform risks:

- Prompt injection.
- Sensitive information disclosure.
- Supply chain risk.
- Insecure plugin/tool design.
- Excessive agency.
- Overreliance on model output.
- Model denial of service.
- Insecure output handling.

How we apply it:

- Agents must not execute tools directly.
- Tool use goes through adapters and permission checks.
- Outputs separate evidence, assumptions, and inferred risks.
- High-risk actions require human approval.
- Output schemas are validated before display or downstream use.

## Practical Project Rules

The platform should follow these rules as it evolves:

- No agent may claim a test passed unless there is evidence.
- No agent may hide uncertainty or missing inputs.
- No final release recommendation should exist without supporting findings.
- No high-risk external action should happen without approval.
- No prompt or agent behavior change should ship without fixture-based evaluation.
- No tool output should be trusted without recording source, time, and status.

## Standards Coverage Matrix

| Platform Capability | ISTQB | ISO 29119 | ISO 25010 | NIST AI RMF | ISO 42001 | OWASP LLM |
| --- | --- | --- | --- | --- | --- | --- |
| Agent architecture and SDLC | Yes | Yes | Partial | Yes | Yes | Partial |
| Tool use and environment interaction | Partial | Yes | Partial | Yes | Yes | Yes |
| Memory, state, and execution | Yes | Yes | Partial | Yes | Yes | Partial |
| Evaluation and tuning | Yes | Yes | Yes | Yes | Yes | Partial |
| Multi-agent coordination | Partial | Partial | Partial | Yes | Yes | Yes |
| Guardrails and accountability | Partial | Yes | Yes | Yes | Yes | Yes |
