# Platform Engineering Criteria

This document defines the engineering criteria for turning the Full Stack QA agent system into a large, accountable agent platform.

## 1. Agent Architecture and SDLC Processes

The system must support clear software delivery practices around agent development.

Core expectations:

- Every agent has a defined role, inputs, outputs, boundaries, and ownership.
- Every agent prompt is versioned and reviewable.
- Changes follow Agile ceremonies: backlog, sprint planning, implementation, review, testing, and release.
- Agent behavior is tested against fixtures before release.
- Each release has traceability from requirement to agent output.

Implementation needs:

- Agent registry.
- Prompt versioning.
- Standard JSON input and output contracts.
- Example requests and expected responses.
- SDLC documentation for agent changes.

## 2. Tool Use and Environment Interaction

Agents should be able to work with tools when the environment supports it, but they must remain useful when tools are unavailable.

Core expectations:

- Agents can request tool execution through controlled adapters.
- Tool outputs are captured as evidence.
- Agents distinguish between observed facts and inferred conclusions.
- Missing tools degrade to planning or review mode.
- High-risk actions require approval.

Tool adapter examples:

- Browser/UI test adapter.
- API request adapter.
- Database query adapter.
- Log parser.
- CI/CD results parser.
- File/artifact reader.

Implementation needs:

- Tool adapter interface.
- Tool permission model.
- Evidence schema.
- Tool execution audit log.
- Error and timeout handling.

## 3. Memory, State, and Execution Management

The platform must track what happened, why it happened, and what should happen next.

Core expectations:

- Each QA run has a unique ID.
- Agent inputs, outputs, tool calls, and review decisions are persisted.
- The system distinguishes short-term run state from long-term project memory.
- Failed or partial runs can be inspected.
- Repeated runs can compare current findings against previous findings.

State types:

- `run_state`: current execution status for one QA run.
- `agent_state`: per-agent status, retries, errors, and outputs.
- `project_memory`: reusable knowledge about the application under test.
- `evidence_store`: tool outputs, logs, screenshots, API responses, and test reports.
- `decision_log`: final recommendations and approval history.

Implementation needs:

- QA run data model.
- State transition rules.
- Persistence layer.
- Retry and timeout policy.
- Historical comparison support.

## 4. Evaluation, Error Analysis, and Tuning

The system must measure whether the agents are useful, accurate, and improving.

Core expectations:

- Agent outputs can be evaluated against expected results.
- Defects in agent behavior are logged and analyzed.
- Prompts can be tuned based on failure patterns.
- Evaluation includes quality, completeness, risk detection, and formatting correctness.
- Human review feedback becomes tuning input.

Evaluation dimensions:

- Requirement coverage.
- Defect detection quality.
- False positives.
- False negatives.
- Severity accuracy.
- Output schema validity.
- Usefulness of test cases.
- Release recommendation quality.

Implementation needs:

- Evaluation fixtures.
- Scoring rubric.
- Error taxonomy.
- Prompt tuning log.
- Human feedback capture.

## 5. Multi-Agent Coordination

The platform must coordinate agents without letting them duplicate work or contradict each other silently.

Core expectations:

- The orchestrator chooses relevant agents based on the work item.
- Agents receive scoped context.
- The review board merges, deduplicates, and ranks findings.
- Conflicts are surfaced rather than hidden.
- Agent execution can be sequential, parallel, or conditional depending on the task.

Coordination patterns:

- `fan_out`: one request goes to multiple agents.
- `pipeline`: one agent's output becomes another agent's input.
- `review_gate`: supervisor reviews before results are accepted.
- `human_escalation`: unclear or risky outputs request human decision.
- `rerun`: failed or low-confidence agent is retried with corrected context.

Implementation needs:

- Agent selection rules.
- Execution graph.
- Conflict resolution rules.
- Result aggregation.
- Review board scoring.

## 6. Guardrails and Accountability

The platform must be safe, transparent, and auditable.

Core expectations:

- Agents must not claim tool execution happened unless evidence exists.
- Agents must label assumptions, missing inputs, and uncertainty.
- High-risk recommendations must include reasoning.
- Sensitive data must be protected.
- Human approval is required for destructive, external, or security-sensitive actions.
- Every final recommendation should be traceable to supporting findings or evidence.

Guardrail categories:

- Input validation.
- Output schema validation.
- Tool permission checks.
- Sensitive data handling.
- Hallucination reduction.
- Human approval gates.
- Audit logging.
- Release recommendation accountability.

Implementation needs:

- Guardrail policy document.
- Output validator.
- Approval workflow.
- Audit log.
- Accountability checklist in review board output.

## Platform-Level Definition of Done

The QA agent platform is not considered complete until it can:

- Accept a QA work item.
- Select appropriate agents.
- Run or simulate those agents.
- Capture structured outputs.
- Store state and evidence.
- Evaluate output quality.
- Merge results into a final review.
- Apply guardrails.
- Display the final results.
- Support human review and iteration.
