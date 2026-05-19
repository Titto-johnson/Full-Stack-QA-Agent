# Full Stack QA Agent Platform

An API-first, dashboard-backed QA agent platform for analyzing requirements, APIs, UI workflows, data behavior, automation opportunities, performance risk, security risk, release readiness, and public GitHub repositories.

The platform runs locally without an LLM key using deterministic mode, and can use OpenAI through environment variables when configured. It is designed around structured contracts, guardrails, evaluation fixtures, adapter audit logs, and GitHub-ready open-source contribution workflows.

## Current Status

Core MVP sprints are complete:

- Sprint 0: Architecture foundation.
- Sprint 1: Prompt and contract layer.
- Sprint 2: API-first backend orchestration.
- Sprint 3: QA dashboard.
- Sprint 4: OpenAI provider integration with local fallback.
- Sprint 5: Expanded evaluation and error analysis.
- Sprint 6: Guardrails and accountability.
- Sprint 7: Tool adapter hardening.
- Sprint 8: GitHub release readiness.

## Features

- 8 specialized QA agents:
  - Requirement QA Agent
  - UI QA Agent
  - API QA Agent
  - Database QA Agent
  - Automation QA Agent
  - Performance QA Agent
  - Security QA Agent
  - Release QA Agent
- QA Orchestrator for agent selection.
- QA Review Board for merged findings and final recommendation.
- Browser dashboard for QA runs, repo reviews, agent catalog, run history, guardrails, and adapter audit.
- Public GitHub repo review for open-source contribution suggestions.
- GitHub issue label, workflow, and contribution-signal inspection.
- Local deterministic provider mode.
- Optional OpenAI provider mode.
- JSON schemas for request, orchestrator, agent, and review outputs.
- Evaluation suite with 9 fixtures.
- Guardrail assessment on every QA run.
- Tool adapter registry and audit log.

## Run Locally

```bash
npm start
```

Open:

```text
http://localhost:3000
```

On Windows, you can also run:

```text
start-local.bat
```

## Environment

Copy the example file only for local use:

```bash
copy .env.example .env
```

Safe local deterministic mode does not require secrets.

Optional OpenAI mode:

```text
LLM_PROVIDER=openai
OPENAI_API_KEY=your-local-key
OPENAI_MODEL=gpt-4.1-mini
```

Optional GitHub API token for higher public API rate limits:

```text
GITHUB_TOKEN=your-local-token
```

Never commit `.env`. `.env.example` intentionally keeps values empty for GitHub release safety.

## Evaluation

```bash
npm run eval
```

If `npm` is unavailable:

```bash
node scripts/eval-qa.js
```

Evaluation validates schemas, agent selection, recommendation ranges, guardrails, and fixture expectations. Reports are written to `eval/reports/latest.json`, which is ignored by Git.

## API

- `GET /health`
- `GET /qa/registry`
- `GET /qa/tool-audit`
- `POST /qa/runs`
- `GET /qa/runs`
- `GET /qa/runs/:id`
- `POST /qa/repo-review`

## Dashboard

The dashboard supports:

- creating structured QA runs
- reviewing public GitHub repositories
- inspecting public issue labels and workflow signals for contribution planning
- viewing review board recommendations and risk scores
- inspecting agent findings, test cases, assumptions, and required inputs
- viewing guardrail status and human-review triggers
- viewing adapter registry and audit history
- browsing previous QA runs

## Documentation

- [Architecture](docs/full-stack-qa-agent-architecture.md)
- [Agile Build Plan](docs/agile-build-plan.md)
- [Platform Engineering Criteria](docs/platform-engineering-criteria.md)
- [Industry Standards Mapping](docs/industry-standards-mapping.md)
- [QA Agent Contract](docs/qa-agent-contract.md)
- [API-First Backend](docs/api-first-backend.md)
- [Evaluation and Error Analysis](docs/evaluation-and-error-analysis.md)
- [Guardrails and Accountability](docs/guardrails-and-accountability.md)
- [Tool Adapter Hardening](docs/tool-adapter-hardening.md)
- [GitHub Repository Review Adapter](docs/github-repo-review-adapter.md)
- [GitHub Release Checklist](docs/github-release-checklist.md)
- [Roadmap](ROADMAP.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)

## Project Structure

- `src/qa/`: QA orchestration, agents, guardrails, evaluation support, repo adapter, tool adapters.
- `src/llm/`: provider abstraction.
- `public/`: dashboard UI.
- `prompts/qa-agents/`: specialist agent prompts.
- `prompts/supervisors/`: orchestrator and review board prompts.
- `schemas/`: JSON schemas.
- `data/qa-agent-categories.json`: agent registry.
- `data/qa-prompt-manifest.json`: prompt and schema manifest.
- `eval/fixtures/`: evaluation fixtures.
- `docs/`: architecture and release documentation.

## Release Safety

Before publishing:

- run evaluation
- confirm no secrets are committed
- confirm `.env`, `data/qa-runs/`, `data/tool-audit/`, and `eval/reports/` are ignored
- keep `.env.example` empty
- verify dashboard and API smoke checks
- review [GitHub Release Checklist](docs/github-release-checklist.md)

## License

MIT
