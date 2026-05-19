# Agile Build Plan

## Product Goal

Build a GitHub-ready Full Stack QA agent system where specialized LLM agents analyze QA work by category, return structured outputs, and produce a consolidated QA review.

## Sprint 0: Architecture Foundation

Goal: Create the basic architecture and agent category map.

Deliverables:

- Full Stack QA category list.
- Standard agent input/output contract.
- Architecture document.
- Platform engineering criteria document.
- Agent category data file.
- Initial prompt file plan.

Definition of done:

- Categories are clearly separated.
- Every category has a named agent.
- Every agent has a responsibility, input expectation, and output expectation.
- The repository can explain the concept to a new contributor.

## Sprint 1: Prompt & Contract Layer

Goal: Create the prompts and JSON contracts for each agent.

Deliverables:

- One prompt per QA agent.
- Orchestrator prompt.
- Review board prompt.
- Example request and example response fixtures.
- Shared request and response schemas.
- Industry standards mapping.
- Prompt manifest for backend loading.

Definition of done:

- Every prompt asks for the same structured output shape.
- The orchestrator can decide which agents should run.
- The review board can summarize agent outputs.
- Example JSON fixtures validate successfully.
- GitHub-tracked data files are not accidentally ignored.

## Sprint 2: Backend Orchestration

Goal: Wire the agent definitions into the Node server.

Deliverables:

- Agent registry loader.
- Orchestrator service.
- LLM call wrapper with local fallback.
- Endpoint to submit QA work.
- Endpoint to retrieve QA review results.
- Local deterministic agent executor.
- Review board service.
- Evaluation script.

Definition of done:

- A user can submit a QA request.
- The server can select relevant agents.
- The server can return structured category-level results.
- Local evaluation passes without an LLM API key.

## Sprint 3: Memory, State, and Execution Management

Goal: Persist QA runs and make execution inspectable.

Deliverables:

- QA run data model.
- Agent execution state model.
- Evidence store model.
- Decision log model.
- Retry, timeout, and partial-failure rules.

Definition of done:

- Every QA run has a unique ID.
- Every agent result is stored.
- Errors and partial results are visible.
- Results can be compared with previous runs.

## Sprint 4: Tool Use and Environment Interaction

Goal: Add controlled tool adapters.

Deliverables:

- Tool adapter interface.
- API request adapter.
- Browser/UI validation adapter.
- Database query adapter.
- Log parser.
- CI/CD result parser.
- Tool audit log.

Definition of done:

- Agents can request tool execution through adapters.
- Tool outputs are stored as evidence.
- Failed or missing tools degrade gracefully.
- High-risk tool actions require approval.
- Adapter registry and audit endpoints are available.
- GitHub repository review uses the adapter audit layer.

## Sprint 5: Dashboard Experience

Goal: Display agent results clearly.

Deliverables:

- QA dashboard view.
- Agent status cards.
- Findings table.
- Test cases view.
- Risk and release recommendation panel.
- New QA run form.
- Run history view.
- Agent registry view.

Definition of done:

- Users can see what each agent did.
- Findings are grouped by category and severity.
- The final review board recommendation is visible.
- Users can submit a QA request through the dashboard.
- Users can retrieve and inspect previous QA runs.

## Sprint 6: Evaluation, Error Analysis, and Tuning

Goal: Measure and improve agent quality.

Deliverables:

- Evaluation fixtures.
- Scoring rubric.
- Error taxonomy.
- Prompt tuning log.
- Human feedback capture.
- Machine-readable evaluation report.
- Multi-domain fixture suite.

Definition of done:

- Agent outputs can be scored.
- Bad outputs can be classified by failure type.
- Prompt improvements are traceable.
- Human feedback can influence future tuning.
- Evaluation covers multiple QA domains and risk profiles.
- Expanded local evaluation suite passes before GitHub release.

## Sprint 4A: Real LLM Provider Integration

Goal: Make the QA agents LLM-powered while keeping local deterministic mode safe for GitHub.

Deliverables:

- OpenAI provider behind the shared provider interface.
- `.env`-based local configuration.
- Empty/safe `.env.example` for release.
- JSON-only model response handling.
- One repair attempt for invalid model JSON.
- Schema validation for model outputs.
- Fallback to deterministic mode when credentials or provider calls fail.
- Guardrail check for unsupported live execution claims.

Definition of done:

- Local deterministic eval passes without an API key.
- OpenAI-selected missing-credentials mode degrades safely.
- Real OpenAI mode can run when a local key is configured.
- Model outputs must pass schema validation before being stored.
- Agents cannot claim live tool execution without evidence.

## Sprint 7: Guardrails and Accountability

Goal: Add safety, traceability, and approval controls.

Deliverables:

- Guardrail policy.
- Output schema validator.
- Sensitive data handling rules.
- Approval workflow.
- Accountability checklist.
- Decision audit log.

Definition of done:

- Agents label assumptions and missing inputs.
- Final recommendations reference supporting evidence.
- Sensitive or risky actions require approval.
- Output contract violations are caught.
- Every QA run includes a guardrail assessment.
- Dashboard displays accountability and human-review indicators.

## Sprint 8: GitHub Readiness

Goal: Prepare the project for upload and collaboration.

Deliverables:

- Clean README.
- Usage examples.
- Environment setup guide.
- Contribution guide.
- Initial issues/backlog.

Definition of done:

- A new developer can clone, configure, run, and understand the project.
- The repo describes the QA-agent architecture and extension points.
