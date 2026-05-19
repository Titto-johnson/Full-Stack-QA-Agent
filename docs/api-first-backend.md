# API-First Backend

The QA platform is designed as an API-first core engine. The web dashboard, GitHub app, Jira plugin, Azure DevOps extension, CI/CD gate, or Slack/Teams bot should all call the same backend API.

## Current Endpoints

### Create QA Run

```text
POST /qa/runs
```

Body: QA request contract.

Returns: completed QA run with orchestrator output, agent results, and review board output.

### List QA Runs

```text
GET /qa/runs
```

Returns: run summaries.

### Get QA Run

```text
GET /qa/runs/:id
```

Returns: one stored QA run.

### Registry Summary

```text
GET /qa/registry
```

Returns: configured categories, active provider status, and schema paths.

### Tool Audit

```text
GET /qa/tool-audit
```

Returns recent tool adapter audit entries.

## Current Provider Mode

The current backend uses a deterministic local provider by default.

Benefits:

- No API key required.
- Safe for GitHub demos.
- Predictable for evaluation.
- Useful before real LLM provider integration.

Future provider support should keep the same service boundary:

- OpenAI.
- Azure OpenAI.
- Anthropic.
- Enterprise model gateway.
- Local model provider.

## OpenAI Provider Mode

For local development, create a `.env` file from `.env.example` and set:

```text
LLM_PROVIDER=openai
OPENAI_API_KEY=your-local-key
OPENAI_MODEL=gpt-4.1-mini
```

Never commit `.env`. The public `.env.example` must keep sensitive values empty before GitHub release.

OpenAI mode:

- Sends orchestrator, agent, and review board prompts through the provider layer.
- Requests JSON-only responses.
- Parses model output into objects.
- Validates output against schemas.
- Attempts one repair pass for invalid JSON/schema output.
- Falls back to deterministic local output if the provider call fails.
- Applies guardrails against unsupported live execution claims.

## Persistence

QA runs are stored locally under:

```text
data/qa-runs/
```

This folder is ignored by Git because it contains runtime output.

Each run stores:

- Normalized request.
- Provider status.
- Orchestrator selection.
- Agent outputs.
- Review board output.
- Timestamps.

## Evaluation

Run:

```bash
npm run eval
```

The evaluation checks:

- Example request can create a QA run.
- Orchestrator output matches contract.
- Every selected agent returns a valid response shape.
- Review board output matches contract.
- Local mode does not claim live tool execution.
- Tool adapter actions are auditable when adapters are used.
